// Run with node tests/topics.cjs. No third-party packages.
const assert=require("node:assert/strict");
const fs=require("node:fs");
const path=require("node:path");
global.window=global;
global.document={documentElement:{},getElementById:()=>({})};
global.SciLanguage={tr:zh=>zh};
require("../topics.js");
require("../examples.js");
const {defaults,auto,validate}=PaperTopics;
const rules=defaults().rules;
assert(auto(rules,"Urban morphology","").includes("form"));
assert(auto(rules,"Example","SAR").includes("remote"));
assert(!auto(rules,"necessary","").includes("remote"));
assert(auto(rules,"土地系统","遥感").includes("remote"));
assert(auto(rules,"Comparing built-up land","").includes("land"));
assert.deepEqual(auto([{id:"custom",words:"遥感；City heat，热岛"}],"CITY HEAT",""),["custom"]);
assert.throws(()=>validate({rules,papers:{"doi:example":{keywords:"",manual:["bad-id"]}}}));
assert.deepEqual(validate(defaults()),defaults());
const grouped=new Map();
const credits=fs.readFileSync(path.resolve(__dirname,"../CREDITS.md"),"utf8");
for(const item of SciExamples){
  const {doi,title,keywords}=item.paper;
  assert(keywords.length && auto(rules,title,keywords.join(", ")).length);
  for(const file of [item.src,item.thumb])assert(fs.statSync(path.resolve(__dirname,"..",file)).size>1000);
  const num=(grouped.get(doi)||0)+1;
  assert(item.path.endsWith("/Fig. "+num));
  assert(credits.includes("| "+path.parse(item.src).name+" | "+num+" |"));
  assert(item.caption.every(Boolean));
  grouped.set(doi,num);
}
assert.deepEqual([...grouped.values()],[4,5,12,7,4,5,5,4]);
console.log("Topic rules, bilingual examples, files and credits OK.");
