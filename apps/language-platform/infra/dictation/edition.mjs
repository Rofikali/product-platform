import {readFile} from 'node:fs/promises';
import {createServer} from 'node:http';
const local=name=>readFile(new URL(name,import.meta.url),'utf8');
function replaceOnce(source,marker,value){
 const parts=source.split(marker);
 if(parts.length!==2)throw new Error('Recheck editor integration marker '+marker.slice(0,45));
 return parts[0]+value+parts[1];
}

// Compose only the speech preview. Never edit public/, carry over its worker,
// or present the writing release's microphone-free notice in the voice UI.
export async function edition({downloadMB}={}){
 let page=await local('../../public/index.html');
 page=replaceOnce(page,'<meta name="description" content="\u0985\u09b8\u09ae\u09c0\u09af\u09bc\u09be \u0986\u09f0\u09c1 \u0987\u0982\u09f0\u09be\u099c\u09c0 \u09b2\u09bf\u0996\u09be\u09f0 \u09ac\u09be\u09ac\u09c7 \u098f\u099f\u09be \u09ac\u09bf\u09a8\u09be\u09ae\u09c2\u09b2\u09c0\u09af\u09bc\u09be \u09aa\u09f0\u09c0\u0995\u09cd\u09b7\u09be\u09ae\u09c2\u09b2\u0995 \u09b8\u0981\u099c\u09c1\u09b2\u09bf\u0964 Free Assamese and English typing prototype.">','<meta name="description" content="\u0995\u09a5\u09be-\u09b2\u09bf\u09aa\u09bf Assamese voice and document studio. Local Assamese dictation, writing and document export.">');
 page=replaceOnce(page,'<title>\u0985\u09b8\u09ae\u09c0\u09af\u09bc\u09be | Language Platform \u2014 Prototype</title>','<title>\u0995\u09a5\u09be-\u09b2\u09bf\u09aa\u09bf | Kotha-Lipi Assamese Voice Studio</title>');
 page=replaceOnce(page,'</head>','<link rel="icon" type="image/svg+xml" href="/icon.svg"><meta property="og:type" content="website"><meta property="og:title" content="Kotha-Lipi Assamese Voice &amp; Document Studio"><meta property="og:description" content="Write Assamese, dictate on this device, and prepare A4 documents in a private browser workspace."><meta name="theme-color" content="#0f2221"><script type="application/ld+json">{"@context":"https://schema.org","@type":"SoftwareApplication","name":"Kotha-Lipi Assamese Voice & Document Studio","applicationCategory":"BusinessApplication","operatingSystem":"Web","inLanguage":["as","en"],"offers":{"@type":"Offer","price":"0"}}</script></head>');
 page=replaceOnce(page,'<section aria-labelledby="offline-heading"','</details><section aria-labelledby="offline-heading"');
 const begin='<section aria-labelledby="offline-heading"',end='<p id="status"';
 const cutoff=page.indexOf(begin),tail=page.indexOf(end);
 if(cutoff<0||tail<=cutoff)throw new Error('Recheck the writing editor sections');
 page=page.slice(0,cutoff)+page.slice(tail);
 page=replaceOnce(page,'<link rel="manifest" href="/manifest.webmanifest">','');
 page=replaceOnce(page,'<script type="module" src="/offline.js"></script>','');
 page=replaceOnce(page,'<a href="#offline-heading" data-as="অফলাইন সঁজুলি">Offline tools</a>',
  '<a href="#dictation" data-as="কথাৰ পৰা লিখনী">Dictation</a>');
 page=replaceOnce(page,'<nav class="workspace-links"','<details id="voice-navigation" class="voice-more-navigation"><summary data-as="অধিক লিখনীৰ সঁজুলি">More writing tools</summary><nav class="workspace-links"');
 page=replaceOnce(page,'</nav></header>','</nav></details></header>');
 page=replaceOnce(page,'<details id="guided" lang="en">','<details id="voice-more-tools" class="voice-more-tools"><summary data-as="অধিক লিখনীৰ সঁজুলি">More writing tools</summary>\n<details id="guided" lang="en">');
 const selector='<select id="interface-language" autocomplete="off"><option value="en" lang="en">English</option><option value="as" lang="as"';
 page=replaceOnce(page,selector+'>',selector+' selected>');
 page=replaceOnce(page,'LANGUAGE PLATFORM · DEVELOPMENT PROTOTYPE','KOTHA-LIPI · LOCAL VOICE STUDIO');
 page=replaceOnce(page,'<p class="eyebrow" lang="en">KOTHA-LIPI · LOCAL VOICE STUDIO','<p class="eyebrow" lang="en"><span class="kotha-mark" aria-hidden="true">অ</span> KOTHA-LIPI · LOCAL VOICE STUDIO');
 page=replaceOnce(page,'অসমীয়া লিখন</h1>','<span lang="as">কথা-লিপি</span><span lang="en"> | Kotha-Lipi</span><small>Assamese Voice &amp; Document Studio</small></h1>');
 page=replaceOnce(page,'Assamese-first writing workspace · free · no account','Assamese voice and document studio · audio stays on this device.');
 page=replaceOnce(page,'<h2 id="editor-heading">লিখনী <span lang="en">/ Editor</span></h2><p class="workspace-description" lang="en" data-as="ইয়াত লিখক। কীবৰ্ডৰ ভাষা বাছক; লিখনী এই টেবত থাকে।">Write here. Choose a keyboard language; your text stays in this tab.</p>', '<h2 id="editor-heading">নথি <span lang="en">/ Document</span></h2><p class="workspace-description" lang="en" data-as="কথাৰ খচৰা সুমুৱাওক, লিখক বা সলনি কৰক।">Insert a speech draft, type, or edit your text here.</p>');
 page=replaceOnce(page,'Roman suggestions <span lang="as">/ অসমীয়া পৰামৰ্শ</span>','Roman word suggestions <span lang="as">/ অসমীয়া পৰামৰ্শ</span>');
 const studioNav='<nav class="kotha-studio-nav" aria-label="Studio tools" lang="en">'+
  '<a href="#dictation" data-studio-panel="home"><span class="rail-glyph" aria-hidden="true">&#8962;</span><span>Home</span></a>'+
  '<a href="#templates" data-studio-panel="templates"><span class="rail-glyph" aria-hidden="true">&#9635;</span><span>Templates</span></a>'+
  '<a href="#dictation" aria-current="page" data-studio-panel="voice"><span class="rail-glyph" aria-hidden="true">&#9675;</span><span>Voice &amp; Model</span></a>'+
  '<a href="#translit-heading" data-studio-panel="dictionary"><span class="rail-glyph" aria-hidden="true">Aa</span><span>Dictionary</span></a>'+
  '<a href="#editor-format-tools" data-studio-panel="tools"><span class="rail-glyph" aria-hidden="true">&#9998;</span><span>Tools</span></a>'+
  '<a href="#layout-tools" data-studio-panel="files"><span class="rail-glyph" aria-hidden="true">&#9635;</span><span>Files</span></a>'+
  '<a href="#notice-privacy" data-studio-panel="privacy"><span class="rail-glyph" aria-hidden="true">&#10003;</span><span>Privacy</span></a></nav>';
 const headerSlots='<div id="studio-header-voice" class="studio-header-voice" role="group" aria-label="Voice tools"><button type="button" id="studio-dictate" class="studio-dictate" aria-controls="dictation"><span aria-hidden="true">&#127908;</span> Voice &rarr; Assamese</button></div>'+
  '<label class="studio-voice-mode"><span class="visually-hidden">Voice input</span><select id="studio-voice-mode" aria-label="Voice input mode"><option value="mic">Assamese voice &middot; this device</option><option value="wav">WAV file</option></select></label>'+
  '<div id="studio-header-status" class="studio-header-status" role="status">On-device model &middot; not loaded</div>'+
  '<div id="studio-header-actions" class="studio-header-actions" role="group" aria-label="Document actions"><span class="studio-unsaved-badge">In this tab &middot; not saved</span></div>';
 page=replaceOnce(page,'</header>',headerSlots+'</header>\n'+studioNav+'\n'+await local('panel.html'));
 page=replaceOnce(page,'<section id="editor-format-tools" class="editor-format-tools" aria-labelledby="text-tools-heading">',
  '<div id="studio-command-menu" class="studio-command-menu" role="listbox" aria-label="Document commands" hidden></div>'+
  '<div id="studio-selection-popover" class="studio-selection-popover" role="group" aria-label="Selected text tools" hidden><div><button type="button" data-select-format="bold" aria-label="Bold selected text">B</button><button type="button" data-select-format="italic" aria-label="Italic selected text"><i>I</i></button><button type="button" data-select-format="underline" aria-label="Underline selected text"><u>U</u></button><button type="button" data-select-format="highlight">Highlight</button><button type="button" id="studio-speak-selection">Speak</button></div><div id="studio-selection-suggestions" class="studio-selection-suggestions" aria-label="Assamese phrase suggestions"></div></div>'+
  '<section id="editor-format-tools" class="editor-format-tools" aria-labelledby="text-tools-heading" data-studio-floating-toolbar="true"><div class="studio-format-gripbar"><button type="button" class="studio-format-grip" aria-label="Move formatting toolbar" aria-describedby="studio-toolbar-help" aria-keyshortcuts="ArrowUp ArrowDown ArrowLeft ArrowRight Home">&#8947;</button><span id="studio-toolbar-help" class="visually-hidden">Drag to move. Use arrow keys to move; Home returns it to the dock.</span><span class="studio-format-title">Document tools</span><button type="button" class="studio-format-pill" aria-label="Expand formatting toolbar">&#8947; Aa &middot; Tools &#9662;</button><button type="button" class="studio-format-collapse" aria-label="Collapse formatting toolbar">&minus;</button></div>');

 const matras=[['া','vowel sign aa'],['ি','vowel sign i'],['ী','vowel sign ii'],['ু','vowel sign u'],['ূ','vowel sign uu'],['ৃ','vowel sign vocalic r'],['ে','vowel sign e'],['ৈ','vowel sign ai'],['ো','vowel sign o'],['ৌ','vowel sign au'],['ং','anusvara'],['ঃ','visarga'],['ঁ','candrabindu'],['্','virama']];
 const conjuncts=['ক্ষ','জ্ঞ','ত্ৰ','শ্ৰ','ঙ্গ','ন্দ','দ্ধ','স্প','স্ত','প্ত','ৰ্ষ'];
 const button=(glyph,label)=>'<button type="button" data-script-insert="'+glyph+'" aria-label="Insert '+label+' '+glyph+'">'+glyph+'</button>';
 const matraHtml=matras.map(([glyph,label])=>button(glyph,label)).join('');
 const conjunctHtml=conjuncts.map(glyph=>button(glyph,'conjunct')).join('');
 const dock='<aside id="script-dock" class="script-dock" aria-labelledby="script-dock-heading">'+
  '<button type="button" id="drawer-close" class="dock-close" aria-label="Close studio drawer">×</button>'+
  '<div class="dock-heading"><p class="dock-kicker" lang="en">ASSAMESE SCRIPT</p><h2 id="script-dock-heading">Smart Script &amp; Matra Dock</h2><p>Write, build a personal dictionary, or open the character palette.</p></div>'+
  '<div class="script-dock-tabs" role="tablist" aria-label="Script tools">'+
  '<button type="button" id="dock-tab-matras" role="tab" aria-selected="true" aria-controls="dock-panel-matras" tabindex="0">Matras &amp; conjuncts</button>'+
  '<button type="button" id="dock-tab-dictionary" role="tab" aria-selected="false" aria-controls="dock-panel-dictionary" tabindex="-1">Dictionary</button>'+
  '<button type="button" id="dock-tab-keyboard" role="tab" aria-selected="false" aria-controls="dock-panel-keyboard" tabindex="-1">Keyboard</button></div>'+
  '<section id="dock-panel-matras" class="dock-tab-panel" role="tabpanel" aria-labelledby="dock-tab-matras" tabindex="0">'+
  '<div class="dock-section" aria-labelledby="matra-heading"><h3 id="matra-heading">Quick matras</h3><div id="quick-matra-grid" class="quick-matra-grid" role="group" aria-label="Assamese vowel signs and marks">'+matraHtml+'</div><h3 id="conjunct-heading">Common conjuncts</h3><div id="quick-conjunct-grid" class="quick-conjunct-grid" role="group" aria-label="Common Assamese conjuncts">'+conjunctHtml+'</div></div></section>'+
  '<section id="dock-panel-dictionary" class="dock-tab-panel" role="tabpanel" aria-labelledby="dock-tab-dictionary" tabindex="0" hidden><p class="dock-panel-intro">Custom Roman mappings are checked and kept in this tab only. Use Apply dictionary to activate your changes.</p></section>'+
  '<section id="dock-panel-keyboard" class="dock-tab-panel" role="tabpanel" aria-labelledby="dock-tab-keyboard" tabindex="0" hidden><p class="dock-panel-intro">Choose a keyboard mode, then insert at the document cursor.</p><div class="studio-keyboard-modes" role="group" aria-label="Keyboard mode"><button type="button" id="studio-phonetic-mode" aria-pressed="false">Phonetic</button><button type="button" id="studio-assamese-mode" aria-pressed="true">Assamese letters</button></div></section>'+
  '<p id="script-dock-status" class="dock-status" role="status">Characters insert at the current selection.</p>'+
  '<nav class="dock-links" aria-label="More writing tools"><a href="#translit-heading">Roman tools</a><a href="#keyboard-heading">Open the full character palette</a><a href="#layout-tools">Format for A4</a></nav>'+
  '<p class="dock-privacy">Text stays in this tab. Export a copy before closing it.</p></aside>';
 const writingStart=page.indexOf('<section class="writing-workspace"');
 const sectionTags=/<\/?section\b[^>]*>/g;
 sectionTags.lastIndex=writingStart;
 let sectionDepth=0,writingEnd=-1,sectionMatch;
 while((sectionMatch=sectionTags.exec(page))){
  if(sectionMatch[0].startsWith('</'))sectionDepth--;
  else sectionDepth++;
  if(sectionDepth===0){writingEnd=sectionMatch.index+sectionMatch[0].length;break;}
 }
 if(writingStart<0||writingEnd<0)throw new Error('Recheck writing workspace boundary');
 let writing=page.slice(writingStart,writingEnd);
 const editorChrome='<div class="studio-document-tabs" aria-label="Open document">'+
  '<div class="studio-document-tab" aria-current="page"><span class="studio-document-icon" aria-hidden="true">&#9635;</span><span>Untitled document</span></div>'+
  '<p>One document &middot; held in this tab</p></div>'+
  '<div class="studio-commandbar" role="group" aria-label="Writing modes and history">'+
  '<button type="button" class="studio-mode-button" id="studio-mode-assamese" data-language="as-IN" aria-pressed="true"><span aria-hidden="true">&#2437;</span> Assamese Typing</button>'+
  '<button type="button" class="studio-mode-button" id="studio-mode-english" data-language="en-IN" aria-pressed="false"><span aria-hidden="true">Aa</span> English Typing</button>'+
  '<a class="studio-format-link" href="#editor-format-tools">Format</a>'+
  '<div id="studio-history-actions" class="studio-history-actions" role="group" aria-label="Undo and redo"></div>'+
  '<div id="studio-inline-actions" class="studio-inline-actions" role="group" aria-label="Quick punctuation"></div></div>'+
  '<div id="studio-format-slot" class="studio-format-slot"></div>';
 writing=replaceOnce(writing,'<section class="writing-workspace" aria-labelledby="editor-heading">','<section class="writing-workspace" aria-labelledby="editor-heading">'+editorChrome);
 const preview='<section id="studio-live-preview" class="studio-live-preview" aria-labelledby="studio-preview-heading" data-preview-mode="web">'+
  '<header class="studio-preview-header"><div><p class="studio-panel-kicker">DOCUMENT VIEW</p><h3 id="studio-preview-heading">Live preview</h3></div>'+
  '<div class="studio-preview-tabs" role="tablist" aria-label="Preview layout">'+
  '<button type="button" role="tab" aria-selected="true" data-preview-mode="web">Web view</button>'+
  '<button type="button" role="tab" aria-selected="false" data-preview-mode="print">Print view</button>'+
  '<button type="button" role="tab" aria-selected="false" data-preview-mode="mobile">Mobile view</button></div></header>'+
  '<div class="studio-preview-stage"><pre id="studio-preview-content" lang="as">Your document preview will appear here.</pre></div>'+
  '<p class="studio-preview-note">Preview only. Edit the single document field above; nothing is saved automatically.</p></section>';
 writing=replaceOnce(writing,'<section id="editor-format-tools" class="editor-format-tools" aria-labelledby="text-tools-heading" data-studio-floating-toolbar="true">',preview+'<section id="editor-format-tools" class="editor-format-tools" aria-labelledby="text-tools-heading" data-studio-floating-toolbar="true">');
 const sidePanel='<aside id="studio-side-panel" class="studio-side-panel" aria-label="Exports and quick tools">'+
  '<section class="studio-side-card"><p class="studio-panel-kicker">TAKE YOUR WORK</p><h2>Export options</h2><p>Make a copy of the document on this device.</p><div id="studio-export-actions" class="studio-export-actions"></div></section>'+
  '<section class="studio-side-card"><p class="studio-panel-kicker">SHORTCUTS</p><h2>Quick tools</h2><nav class="studio-shortcuts" aria-label="Quick tools">'+
  '<a href="#templates">&#9635; <span>Document templates</span></a><a href="#editor-format-tools">Aa <span>Text formatting</span></a>'+
  '<a href="#script-dock">&#2437; <span>Assamese characters</span></a><a href="#layout-tools">&#9635; <span>A4 page setup</span></a></nav></section>'+
  '<section class="studio-side-card studio-privacy-card"><p class="studio-panel-kicker">PRIVATE BY DESIGN</p><h2>Your text stays here</h2><p>Text is kept in this browser tab. Export a copy before closing. No automatic saving.</p><div id="studio-session-actions"></div></section></aside>';
 page=page.slice(0,writingStart)+'<div class="kotha-studio-grid">'+writing+dock+'</div>'+sidePanel+page.slice(writingEnd);
 page=page.replace('class="session-disclosure"','id="session-disclosure" class="session-disclosure"');
 if(downloadMB){
  const controls=(await local('download.html')).replaceAll('MODEL_MB',String(downloadMB));
  const marker='<button type="button" class="voice-primary" id="speech-load"';
  page=replaceOnce(page,'<div class="toolbar voice-command-controls">\n'+marker,controls+'<div class="toolbar voice-command-controls">\n'+marker);
  page=replaceOnce(page,'AI4Bharat IndicConformer · Assam AI Initiative (AAII) INT8 ONNX conversion · CC BY 4.0 · ONNX Runtime Web 1.24.3',
   '<a href="https://huggingface.co/ai4bharat/IndicConformer" target="_blank" rel="noopener noreferrer">AI4Bharat IndicConformer</a> · '+
   '<a href="https://huggingface.co/aaiiaxom/indicconformer-assamese-onnx-int8/tree/171389d94c147c2af165ba2e34e52c1d6457e0c0" target="_blank" rel="noopener noreferrer">Assam AI Initiative INT8 ONNX conversion</a> · '+
   '<a href="https://creativecommons.org/licenses/by/4.0/" target="_blank" rel="noopener noreferrer">CC BY 4.0</a>. Split for download. Model weights unchanged. '+
   '<a href="https://www.npmjs.com/package/onnxruntime-web/v/1.24.3" target="_blank" rel="noopener noreferrer">ONNX Runtime Web 1.24.3</a>');
  page=replaceOnce(page,'Assamese voice and document studio · audio stays on this device.','Speak &middot; Type &middot; Format &middot; Export');
 }
 const [body,rest]=page.split('<footer lang="en">');
 if(!rest||!rest.includes('</footer>'))throw new Error('Missing editor footer');
 const canvasPill='<div id="studio-canvas-pill" class="studio-canvas-pill" role="group" aria-label="Document status and view">'+
  '<span id="studio-document-metrics" aria-live="off">Words: 0 · Chars: 0</span>'+
  '<span class="studio-zoom-controls" role="group" aria-label="Document zoom">'+
  '<button type="button" id="studio-zoom-down" aria-label="Zoom out">−</button><output id="studio-zoom-value">100%</output><button type="button" id="studio-zoom-up" aria-label="Zoom in">+</button></span>'+
  '<button type="button" id="studio-keyboard-toggle" aria-pressed="false">⌨ Keyboard</button></div>';
 page=body+canvasPill+'<footer lang="en">Local speech preview. No automatic saving. Check each draft. Finish customer clears speech and document state in this tab. Check clipboard and downloaded files separately.</footer>'+rest.split('</footer>')[1];
 if(/offline\.js|release-notices|no speech recognition/i.test(page))throw new Error('Mixed editions');
 if(downloadMB)page=replaceOnce(page,'Local speech preview.','Speech beta. Static files are downloaded from this site. Audio stays on this device.');
 const reset='session++;documentRevision++;beforeEdit=null;compositionBefore=null;';
 let editorSource=replaceOnce(await local('../../public/app.js'),reset,'voice.reset();window.dispatchEvent(new Event("kotha:customer-reset"));'+reset);
 editorSource=replaceOnce(editorSource,'documentRevision++;count();historyControls();','documentRevision++;count();historyControls();window.dispatchEvent(new Event("kotha:document-changed"));');
 const editor=editorSource;
 const assets=new Map([
  ['/',page],['/app.js',editor+'\n'+await local('bridge.js')],
  ['/style.css',await local('../../public/style.css')+'\n'+await local('panel.css')]
 ]);
 for(const name of ['text.js','transliteration.js','documents.js','docx-export.js','document-templates.js',
  'document-search.js','keyboard.js','icon.svg'])assets.set('/'+name,await local('../../public/'+name));
 for(const name of ['dictation.mjs','audio.mjs','capture.mjs','recorder.mjs','voice-activity.mjs','recognize.mjs','measure.mjs','model-source.mjs','model-parts.mjs'])
  assets.set('/'+name,await local(name));
 return assets;
}

export const policy={
 'Content-Security-Policy':"default-src 'none'; script-src 'self' 'wasm-unsafe-eval'; worker-src 'self'; style-src 'self'; connect-src 'self'; img-src 'self'; base-uri 'none'; frame-ancestors 'none'; form-action 'none'",
 'Permissions-Policy':'microphone=(self), camera=(), geolocation=()',
 'Cross-Origin-Opener-Policy':'same-origin',
 'Cross-Origin-Resource-Policy':'same-origin',
 'Cache-Control':'no-store','X-Content-Type-Options':'nosniff','X-Frame-Options':'DENY','Referrer-Policy':'no-referrer'
};
const types={html:'text/html;charset=utf-8',js:'text/javascript;charset=utf-8',mjs:'text/javascript;charset=utf-8',
 css:'text/css;charset=utf-8',json:'application/json',svg:'image/svg+xml',wasm:'application/wasm',onnx:'application/octet-stream',bin:'application/octet-stream'};

export function server(assets,headers=policy){
 const instance=createServer((req,res)=>{
  const host=req.headers.host,port=instance.address().port;
  const reject=status=>{res.writeHead(status,{...headers,Connection:'close'});res.end();};
  if(host!=='127.0.0.1:'+port&&host!=='localhost:'+port)return reject(403);
  if(req.method!=='GET'||req.headers['transfer-encoding']||req.headers['content-length'])return reject(405);
  if(!assets.has(req.url))return reject(404);
  const data=assets.get(req.url),type=req.url==='/'?'html':req.url.split('.').at(-1);
  res.writeHead(200,{...headers,'Content-Type':types[type],'Content-Length':Buffer.byteLength(data)});
  res.end(data);
 });
 instance.on('checkContinue',(_,res)=>{res.writeHead(417,headers);res.end();});
 return instance;
}
