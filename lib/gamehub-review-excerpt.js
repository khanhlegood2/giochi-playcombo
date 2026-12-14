'use strict';
// Presentation-only local excerpt. Never use truncation to enforce privacy,
// validate submitted text, sanitize HTML or determine review identity.
function reviewExcerpt(text){
 if(typeof text!=='string')return {excerpt:'',truncated:false};
 const points=Array.from(text);let excerpt=points.slice(0,500).join('');
 // Five logical lines, not five visual CSS lines. Treat CRLF as one break.
 const breaks=/\r\n|\r|\n/g;let match,count=0;
 while((match=breaks.exec(excerpt))!==null){if(++count===5){excerpt=excerpt.slice(0,match.index);break}}
 return {excerpt,truncated:excerpt.length<text.length};
}
module.exports={reviewExcerpt};
