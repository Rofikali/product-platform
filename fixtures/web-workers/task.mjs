self.onmessage = ({data}) => {
 const input = new Uint8Array(data.input);
 switch(input[0]){
  case 1: {const result=Uint8Array.from(input,x=>x^255);self.postMessage({ok:true,output:result.buffer},[result.buffer]);break;}
  case 2: for(;;) {} // Deliberate infinite computation: timeout must terminate.
  case 3: self.postMessage({ok:false});break;
  case 4: self.postMessage({ok:true,output:'invalid'});break;
  case 5: self.postMessage({ok:true,output:new ArrayBuffer(128)});break;
  case 6: throw Error('synthetic worker error');
  default: self.postMessage({ok:false});
 }
};
