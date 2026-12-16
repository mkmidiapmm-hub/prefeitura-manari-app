// Validação de formato e dígitos verificadores; não comprova identidade ou existência do CPF.
// Utilizar também no servidor. Nunca registrar o identificador em logs.
export function normalizeCpf(value){const raw=String(value??"").trim();if(!/^(?:\d{11}|\d{3}\.\d{3}\.\d{3}-\d{2})$/.test(raw))return null;const cpf=raw.replace(/\D/g,"");if(/^(\d)\1{10}$/.test(cpf))return null;for(let n=9;n<=10;n++){let sum=0;for(let i=0;i<n;i++)sum+=Number(cpf[i])*(n+1-i);const check=(sum*10)%11;if(Number(cpf[n])!==(check===10?0:check))return null;}return cpf;}

export function parseStaffLogin(value){const raw=String(value??"").trim();if(/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(raw))return {kind:"email",identifier:raw.toLowerCase()};const cpf=normalizeCpf(raw);return cpf?{kind:"cpf",identifier:cpf}:null;}
