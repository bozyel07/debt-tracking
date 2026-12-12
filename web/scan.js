// Cheque photo reader: Data Matrix (Findeks karekod) for serial, bank and tax number,
// printed-text OCR for the cheque owner's name. Libraries load only when a photo is scanned.
(function(root){
  const ZXING='https://cdn.jsdelivr.net/npm/@zxing/library@0.21.3/umd/index.min.js';
  const TESS='https://cdn.jsdelivr.net/npm/tesseract.js@5.1.1/dist/tesseract.min.js';
  const LANG='https://cdn.jsdelivr.net/npm/@tesseract.js-data/tur@1.0.0/4.0.0_best_int';
  // EFT bank codes used on Turkish cheques and IBANs.
  const BANKS={'0010':'Ziraat Bank','0012':'Halkbank','0015':'VakıfBank','0032':'TEB','0046':'Akbank','0059':'Şekerbank','0062':'Garanti','0064':'İş Bankası','0067':'Yapı Kredi','0099':'ING','0103':'Fibabanka','0111':'QNB','0123':'HSBC','0124':'Alternatif Bank','0125':'Burgan Bank','0134':'Denizbank','0135':'Anadolubank','0146':'Odeabank','0203':'Albaraka Türk','0205':'Kuveyt Türk','0206':'Türkiye Finans','0209':'Ziraat Katılım','0210':'Vakıf Katılım','0211':'Emlak Katılım'};
  const WORDS=[['HALKBANK','Halkbank'],['AKBANK','Akbank'],['ZİRAAT KATILIM','Ziraat Katılım'],['ZIRAAT KATILIM','Ziraat Katılım'],['ZİRAAT','Ziraat Bank'],['ZIRAAT','Ziraat Bank'],['YAPI KREDİ','Yapı Kredi'],['YAPI KREDI','Yapı Kredi'],['DENİZBANK','Denizbank'],['DENIZBANK','Denizbank'],['İŞ BANKASI','İş Bankası'],['IS BANKASI','İş Bankası'],['İŞBANK','İş Bankası'],['GARANTİ','Garanti'],['GARANTI','Garanti'],['QNB','QNB'],['FİNANSBANK','QNB'],['VAKIFBANK','VakıfBank'],['TÜRK EKONOMİ','TEB'],['TEB','TEB'],['KUVEYT','Kuveyt Türk'],['ALBARAKA','Albaraka Türk'],['ŞEKERBANK','Şekerbank']];

  /** Reads the karekod text: "KKB 00 <serial10> <bank4> <branch5> <account16> <taxId11> <mersis16> <hash>". */
  function parseKarekod(s){if(!s)return null;const p=String(s).trim().split(/\s+/);let i=p.indexOf('KKB');if(i<0)i=0;else i+=2;
    const serial=p[i],bank=p[i+1],branch=p[i+2],account=p[i+3],tax=p[i+4];
    if(!/^\d{6,12}$/.test(serial||'')||!/^\d{4}$/.test(bank||''))return null;
    const tid=(tax||'').replace(/^0(?=\d{10}$)/,'');
    return{serial:String(+serial),bankCode:bank,bankName:BANKS[bank]||'',branch:(branch||'').replace(/^0+(?=\d{4})/,''),account:(account||'').replace(/^0+/,''),taxId:/^\d{10,11}$/.test(tid)?tid:''};}

  /** Pulls what it can from OCR text of the printed side. */
  function parseText(txt){const T=String(txt||'').toLocaleUpperCase('tr').replace(/[|]/g,'I');const o={};
    let m=T.match(/SER[İI1]\s*N[O0]\s*[.:]?\s*(\d[\d ]{5,9}\d)/);if(m)o.serial=String(+m[1].replace(/ /g,''));
    m=T.match(/T\.?\s*C\.?\s*K\.?\s*N\.?\s*[.:]?\s*(\d{10,11})/)||T.match(/V\.?\s*K\.?\s*N\.?[^\d\n]{0,12}(\d{10,11})/);if(m)o.taxId=m[1];
    m=T.replace(/ /g,'').match(/TR\d{2}(\d{5})\d{17}/);if(m){const c=m[1].slice(1);o.bankCode=c;o.bankName=BANKS[c]||'';}
    if(!o.bankName)for(const[w,n]of WORDS)if(T.includes(w)){o.bankName=n;break;}
    m=T.match(/(\d{3,5})\s*[-–]\s*([A-ZÇĞİÖŞÜ .]{3,40}?)\s*ŞUBES[İI]/);if(m)o.branchName=m[2].trim()+' '+'ŞUBESİ';
    // Owner: printed company or person name next to MERSİS / SERİ / VKN lines.
    const corp=/(LİMİTED|LTD|ŞİRKET|ŞTİ|A\.?\s?Ş\.?|ANONİM|SANAYİ|TİCARET|NAKLİYAT|İNŞAAT|LOJİSTİK|PETROL|GIDA|TARIM|OTOMOTİV|MADENCİLİK|TURİZM)/;
    const parts=[];for(let line of T.split('\n')){if(!corp.test(line))continue;
      line=line.replace(/MERS[İI]S\s*N[O0]\.?\s*[\d ]+/g,' ').replace(/SER[İI]\s*N[O0]\.?\s*[\d ]+/g,' ').replace(/V\.?K\.?N\.?.*?\d{10,11}/g,' ').replace(/KEŞİDECİ.*$/,' ').replace(/[^A-ZÇĞİÖŞÜ .&-]/g,' ').replace(/\s+/g,' ').trim();
      line=line.replace(/^(?:[A-ZÇĞİÖŞÜ]{1,2}\s)+/,'').trim();if(line.length>=4)parts.push(line);}
    if(parts.length){let s=parts.join(' ').replace(/\s+/g,' ').trim();s=s.replace(/ŞİRKE$/,'ŞİRKETİ').replace(/LİMİTED ŞİRKET$/,'LİMİTED ŞİRKETİ');o.owner=s.slice(0,90);}
    o.score=['serial','taxId','bankName','owner'].filter(k=>o[k]).length+(/ŞUBES|ÇEK|KEŞİDE|EMRİNE|ÖDEYİNİZ/.test(T)?1:0);return o;}

  /** Searches a grey image for the Data Matrix code: whole picture first, then overlapping windows. */
  function findCode(Z,region,W,H){const hints=new Map([[Z.DecodeHintType.POSSIBLE_FORMATS,[Z.BarcodeFormat.DATA_MATRIX]],[Z.DecodeHintType.TRY_HARDER,true]]);
    const tryOne=r=>{const lum=new Z.RGBLuminanceSource(r.gray,r.w,r.h);for(const B of [Z.HybridBinarizer,Z.GlobalHistogramBinarizer]){try{const rd=new Z.MultiFormatReader();rd.setHints(hints);return rd.decode(new Z.BinaryBitmap(new B(lum))).getText();}catch(e){}}return null;};
    const end=Date.now()+12000;let t=tryOne(region(0,0,W,H,1));if(t)return t;
    for(const f of [0.42,0.3,0.2]){const s=Math.round(Math.min(W,H)*f*1.15),step=Math.max(8,Math.round(s/2.5));const sc=Math.max(1,Math.min(3,360/s));
      for(let y=0;y+s<=H+step/2;y+=step)for(let x=0;x+s<=W+step/2;x+=step){const r=region(Math.min(x,W-s),Math.min(y,H-s),s,s,sc);t=tryOne(r);if(t)return t;if(Date.now()>end)return null;}}
    return null;}

  const loaded={};
  function load(src){return loaded[src]||(loaded[src]=new Promise((ok,no)=>{const s=document.createElement('script');s.src=src;s.onload=ok;s.onerror=()=>{delete loaded[src];no(new Error('net'));};document.head.appendChild(s);}));}
  function readImage(file){return new Promise((ok,no)=>{const u=URL.createObjectURL(file),i=new Image();i.onload=()=>{ok(i);setTimeout(()=>URL.revokeObjectURL(u),1000);};i.onerror=()=>no(new Error('image'));i.src=u;});}
  function canvasOf(img,max,rot){const k=Math.min(1,max/Math.max(img.naturalWidth,img.naturalHeight));const w=Math.round(img.naturalWidth*k),h=Math.round(img.naturalHeight*k);
    const c=document.createElement('canvas');c.width=w;c.height=h;const g=c.getContext('2d');if(rot){g.translate(w,h);g.rotate(Math.PI);}g.drawImage(img,0,0,w,h);return c;}
  function greyRegion(src){return(x,y,w,h,sc)=>{const c=document.createElement('canvas');c.width=Math.round(w*sc);c.height=Math.round(h*sc);const g=c.getContext('2d',{willReadFrequently:true});g.imageSmoothingEnabled=true;g.drawImage(src,x,y,w,h,0,0,c.width,c.height);
    const d=g.getImageData(0,0,c.width,c.height).data,o=new Uint8ClampedArray(c.width*c.height);for(let i=0,j=0;j<o.length;i+=4,j++)o[j]=(d[i]*77+d[i+1]*150+d[i+2]*29)>>8;return{gray:o,w:c.width,h:c.height};};}

  async function scan(file,progress){progress=progress||(()=>{});const img=await readImage(file);const out={};
    // 1. Data Matrix
    progress('code');let code=null;
    try{if('BarcodeDetector'in root){const fm=await BarcodeDetector.getSupportedFormats();if(fm.includes('data_matrix')){const r=await new BarcodeDetector({formats:['data_matrix']}).detect(canvasOf(img,2400));if(r[0])code=r[0].rawValue;}}}catch(e){}
    if(!code){await load(ZXING);const c=canvasOf(img,2000);code=findCode(root.ZXing,greyRegion(c),c.width,c.height);}
    const k=parseKarekod(code);if(k)Object.assign(out,k,{fromCode:true});
    // 2. Printed text (owner name; also fills anything the code did not give)
    progress('text');let best=null;
    try{await load(TESS);const w=await root.Tesseract.createWorker('tur',1,{langPath:LANG,gzip:true});
      for(const rot of [0,1]){const r=await w.recognize(canvasOf(img,2000,rot));const p=parseText(r.data.text);p.text=r.data.text;if(!best||p.score>best.score)best=p;if(best.score>=3)break;}
      await w.terminate();}catch(e){if(!k)throw e;}
    if(best){for(const f of ['serial','taxId','bankName','bankCode','owner','branchName'])if(best[f]&&!out[f])out[f]=best[f];out.text=best.text;}
    if(!out.serial&&!out.owner&&!out.bankName)throw new Error('nothing');return out;}

  root.DT_SCAN={scan,parseKarekod,parseText,findCode,BANKS};
})(typeof window!=='undefined'?window:globalThis);
