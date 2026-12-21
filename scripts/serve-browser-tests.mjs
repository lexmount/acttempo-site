import {createServer} from 'node:http';
import {readFile,stat,realpath} from 'node:fs/promises';
import {resolve,join,extname,sep} from 'node:path';

const root=await realpath('web/out');
const rules=(await readFile(join(root,"_headers"),"utf8")).trim().split(/\n(?=\/)/).map(block=>{
  const [pattern,...lines]=block.split("\n");
  const headers=Object.fromEntries(lines.filter(line=>line.trim()).map(line=>{
    const colon=line.indexOf(":");
    return [line.slice(0,colon).trim(),line.slice(colon+1).trim()];
  }));
  return {pattern,headers};
});
const types={'.mp4':'video/mp4','.html':'text/html','.js':'text/javascript','.css':'text/css','.json':'application/json','.svg':'image/svg+xml','.png':'image/png','.ico':'image/x-icon','.webmanifest':'application/manifest+json'};
const server=createServer(async(request,response)=>{
  try {
    const pathname=decodeURIComponent(new URL(request.url,'http://localhost').pathname);
    let file=resolve(root,`.${pathname}`);
    if(file!==root&&!file.startsWith(root+sep)){response.writeHead(404).end();return;}
    let target;
    for(const candidate of [file,`${file}.html`,join(file,'index.html')]) {
      if(!candidate.startsWith(root+sep))continue;
      try { if((await stat(candidate)).isFile()){target=candidate;break;} }
      catch(error) { if(!['ENOENT','ENOTDIR'].includes(error.code))throw error; }
    }
    if(!target){response.writeHead(404).end();return;}
    file=await realpath(target);
    if(!file.startsWith(root+sep)){response.writeHead(404).end();return;}
    const body=await readFile(file);
    for(const {pattern,headers} of rules){
      const matches=pattern.endsWith("*")?pathname.startsWith(pattern.slice(0,-1)):pathname===pattern;
      if(matches) for(const [name,value] of Object.entries(headers))response.setHeader(name,value);
    }
    if (extname(file) === '.mp4') {
      response.setHeader('Accept-Ranges','bytes');
      const range = /^bytes=(\d+)-(\d*)$/.exec(request.headers.range ?? '');
      if (range) {
        const start = Number(range[1]);
        const end = range[2] ? Math.min(Number(range[2]),body.length-1) : body.length-1;
        if (start > end) {
          response.writeHead(416,{'Content-Range':'bytes */'+body.length}).end();
          return;
        }
        response.writeHead(206,{'Content-Type':types['.mp4'],'Content-Length':end-start+1,
          'Content-Range':`bytes ${start}-${end}/${body.length}`});
        response.end(body.subarray(start,end+1));
        return;
      }
    }
    response.writeHead(200,{'Content-Type':types[extname(file)]??(extname(file)?'application/octet-stream':'text/html')});
    response.end(body);
  } catch {
    response.writeHead(404).end();
  }
});
server.listen(4173,'127.0.0.1');
