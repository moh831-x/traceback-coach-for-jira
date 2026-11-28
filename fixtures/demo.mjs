export const pythonTrace=`Traceback (most recent call last):
  File "/srv/shop/api/checkout.py", line 84, in create_order
    contact = build_contact(cart)
  File "/srv/shop/domain/contact.py", line 27, in build_contact
    return {"email": cart["email"].strip()}
KeyError: 'email'`;
export const jsTrace=`TypeError: Cannot read properties of undefined (reading 'postcode')
    at estimateShipping (src/shipping.js:42:9)
    at buildCart (src/cart.js:98:12)`;
const adf=text=>({type:'doc',version:1,content:[{type:'codeBlock',attrs:{language:'python'},content:[{type:'text',text}]}]});
export const issue={id:'10418',key:'SHOP-418',summary:'Guest checkout fails when contact email is missing',status:'In Progress',project:'Shop Platform',assignee:'Alex Morgan',fixVersions:['Checkout 2.8'],links:[{key:'SHOP-390',summary:'Define guest-contact validation contract',relationship:'is blocked by'}]};
export const sources=[{id:'description',label:'Issue description',text:pythonTrace},{id:'comment:42',label:'Comment · Jamie Chen · 2026-11-28',text:jsTrace}];
export const candidates=[
  {id:'10291',key:'SHOP-291',fields:{summary:'Guard missing email at guest checkout',description:adf(pythonTrace.replace('line 84','line 61').replace('line 27','line 19')),status:{name:'Done'},assignee:{displayName:'Jamie Chen'},fixVersions:[{name:'Checkout 2.6.1'}]}},
  {id:'10402',key:'SHOP-402',fields:{summary:'KeyError in partner customer import',description:adf(`Traceback (most recent call last):\n  File "jobs/importer.py", line 12, in sync_customer\n    value = row["email"]\nKeyError: 'email'`),status:{name:'To Do'},assignee:null,fixVersions:[]}},
  {id:'10403',key:'SHOP-403',fields:{summary:'Shipping estimate fails for incomplete address',description:adf(jsTrace),status:{name:'In Review'},assignee:{displayName:'Priya Shah'},fixVersions:[{name:'Checkout 2.8'}]}}
];
