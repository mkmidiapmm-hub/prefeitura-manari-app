// Regras puras compartilháveis; o servidor deve aplicá-las independentemente da interface.
// Não autentica usuários nem concede permissões. A expiração usa milissegundos UTC.
export function enrollmentInput({name,cpf,email,department,role}={},normalizeCpf){const fullName=String(name??"").trim();const normalized=normalizeCpf(cpf);const address=String(email??"").trim().toLowerCase();const code=String(department??"").trim();if(fullName.length<2||fullName.length>160||!normalized||!code||code.length>100||!["staff","manager"].includes(role))return null;if(address&&(!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(address)||address.length>254))return null;return {name:fullName,cpf:normalized,email:address||null,department:code,role};}

export function personalPasswordAllowed(temporary,personal,confirmation){if(typeof temporary!=="string"||typeof personal!=="string"||typeof confirmation!=="string"||personal!==confirmation||personal===temporary)return false;let chars=0,bytes=0;for(const c of personal){const n=c.codePointAt(0);if(n>=0xd800&&n<=0xdfff)return false;chars++;bytes+=n<128?1:n<2048?2:n<65536?3:4;}return chars>=8&&bytes<=72;}

export function enrollmentAvailable(record,now){return !!record&&record.state==="pending"&&Number.isFinite(now)&&Number.isFinite(record.expiresAt)&&now<record.expiresAt;}
