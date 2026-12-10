// Only allow fields used by the CV renderer. No arbitrary client properties.
export const MAX_MODEL=2*1024*1024;
export function validateModel(input,fail,validBirthdate){
 const bad=message=>{throw fail(400,message);};
 let raw=input;if(typeof raw==='string'){if(new TextEncoder().encode(raw).length>MAX_MODEL)bad('Dữ liệu CV quá lớn.');try{raw=JSON.parse(raw);}catch{bad('Dữ liệu CV không hợp lệ.');}}
 if(!raw||typeof raw!=='object'||!raw.values||!Array.isArray(raw.experiences)||!Array.isArray(raw.languages))bad('Dữ liệu CV không hợp lệ.');
 const field=(obj,k,max,required=false)=>{const v=obj?.[k]??'';if(typeof v!=='string'||v.length>max||(required&&!v.trim()))bad('Vui lòng kiểm tra '+k+'.');return v.trim();};
 const values={};for(const [k,max,req] of [['fullname',200,1],['position',200,1],['birthdate',10,1],['gender',20,1],['country',100,1],['folk',100,1],['phone',40,1],['email',320,1],['address',500,1],['degree',30,1],['school',300,1],['additionalSkills',700,0]])values[k]=field(raw.values,k,max,req);
 if(raw.values.city!==undefined){for(const k of ['city','district','ward'])values[k]=field(raw.values,k,200,k==='city');const address=[values.ward,values.district,values.city].filter(Boolean).join(', ');if(address!==values.address)bad('Địa chỉ CV không đồng nhất.');}
 values.fullname=values.fullname.toLocaleUpperCase('vi-VN');values.position=values.position.toLocaleUpperCase('vi-VN');values.introducer='FINNIE';
 if(!validBirthdate(values.birthdate)||!['Nam','Nữ','Khác'].includes(values.gender)||!/^\+?\d{7,15}$/.test(values.phone.replace(/[ .()-]/g,''))||!(/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(values.email)||/^@[A-Za-z0-9_]{1,32}$/.test(values.email)))bad('Ngày sinh, giới tính, số điện thoại hoặc Email/Telegram không hợp lệ.');
 const advanced=['Đại học','Cao đẳng'].includes(values.degree);if(!advanced&&!/^([1-9]|1[0-2])\/12$/.test(values.degree))bad('Chọn trình độ học vấn hợp lệ.');
 for(const [k,max] of [['fromYear',4],['toYear',4],['major',300],['classification',100]])values[k]=advanced?field(raw.values,k,max,true):'';
 const year=v=>/^\d{4}$/.test(v)&&+v>=1900&&+v<=2100;
 if(advanced&&(!year(values.fromYear)||!year(values.toYear)||+values.toYear<+values.fromYear))bad('Năm học không hợp lệ.');
 if(raw.experiences.length<1||raw.experiences.length>30||raw.languages.length>30)bad('Số lượng kinh nghiệm hoặc ngoại ngữ không hợp lệ.');
 const month=v=>{const n=Number(String(v).match(/\d+/)?.[0]);return Number.isInteger(n)&&n>=1&&n<=12?n:0;};
 const experiences=raw.experiences.map(x=>{const e={};for(const [k,max] of [['fromMonth',20],['fromYear',4],['toMonth',20],['toYear',4],['companyName',300],['positionAgo',300],['desPositionAgo',4000]])e[k]=field(x,k,max,true);if(!month(e.fromMonth)||!month(e.toMonth)||!year(e.fromYear)||!year(e.toYear)||(+e.fromYear*12+month(e.fromMonth)>+e.toYear*12+month(e.toMonth)))bad('Thời gian kinh nghiệm không hợp lệ.');return e;});
 const languages=raw.languages.map(v=>field({v},'v',100,true));
 const avatar=field(raw,'avatar',1600000,true);if(!/^data:image\/jpeg;base64,[A-Za-z0-9+/]+={0,2}$/.test(avatar)||!avatar.startsWith('data:image/jpeg;base64,/9j/'))bad('Ảnh chân dung JPG không hợp lệ.');
 const result={values,experiences,languages,avatar};if(new TextEncoder().encode(JSON.stringify(result)).length>MAX_MODEL)bad('Dữ liệu CV quá lớn.');return result;
}
