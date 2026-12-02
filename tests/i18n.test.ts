import {test} from 'node:test';
import assert from 'node:assert/strict';
import {detectLocale,fromAcceptLanguage,translator,locales,formatNumber,supportedLocale} from '../packages/i18n/src/index';
import {loginPage} from '../apps/bridge/src/login';
import {newSecrets,validCode,CODE_ALPHABET} from '../apps/bridge/src/lan';

test('browser locales, language priorities and English fallback',()=>{
 assert.equal(detectLocale(['es-MX','en-US']),'es');
 assert.equal(detectLocale(['ja-JP','uk-UA']),'uk');
 assert.equal(detectLocale(['zh-Hant-TW']),'en');
 assert.equal(supportedLocale('PT_BR'),'pt');
 assert.equal(fromAcceptLanguage('fr-FR,ru-RU;q=0.9,en;q=0.8'),'ru');
 assert.equal(fromAcceptLanguage('es;q=0,pt-BR;q=0.3,en;q=0.5'),'en');
 assert.equal(fromAcceptLanguage(undefined),'en');
});
test('UTF-8 catalog, substitutions and number formats',()=>{
 assert.equal(translator('es')('battery'),'Batería');
 assert.equal(translator('ru')('sessionCode'),'Код сеанса');
 assert.equal(translator('uk')('current',{name:'Cordon'}),'Поточна: Cordon');
 assert.equal(formatNumber('es',123.45),'123,45');
 assert.equal(formatNumber('en',123.45),'123.45');
 for(const l of locales){const page=loginPage(l,l);assert.equal(Buffer.from(page,'utf8').toString('utf8'),page);assert.ok(page.includes(`lang="${l}"`));assert.ok(page.includes('charset="UTF-8"'));assert.ok(page.includes('maxlength="10"'));assert.ok(page.includes(`/login?lang=${l}`));}
 assert.ok(loginPage('es').includes('action="/login"'));
 assert.ok(loginPage('es',null,true).includes('Código de sesión incorrecto'));
});
test('ten-character random codes, case-insensitive verification and separate session secret',()=>{
 assert.equal(CODE_ALPHABET.length,32);
 const generated=new Set<string>();
 for(let i=0;i<256;i++){const {code,session}=newSecrets();assert.match(code,/^[A-HJ-NP-Z2-9]{10}$/);assert.match(session,/^[a-f0-9]{64}$/);assert.ok(validCode(code.toLowerCase(),code));assert.ok(validCode(` ${code} `,code));assert.ok(!validCode(code+'A',code));assert.ok(!validCode('０'+code.slice(1),code));generated.add(code);}
 assert.equal(generated.size,256);
});
