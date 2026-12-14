'use strict';
// Local preview presentation only. These are not catalog identities or access
// rules. Search matches the displayed title, not a backend or external API.
function matchesPreviewFilter(title,status,query,filter){
 return (filter==='all'||status===filter)&&title.toLocaleLowerCase().includes(query.trim().toLocaleLowerCase());
}
function filtersAfterPreviewSave(title,status,query,filter){
 // Preserve a useful visible filter, but reveal a successfully saved record
 // when it would otherwise disappear. Cancel/validation failure never call this.
 return matchesPreviewFilter(title,status,query,filter)?{query,filter}:{query:'',filter:'all'};
}
module.exports={matchesPreviewFilter,filtersAfterPreviewSave};
