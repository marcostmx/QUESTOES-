import fs from 'fs';
import path from 'path';
import { describe, expect, it } from 'vitest';

/**
 * As regras do Firestore só aceitam os campos listados em profileKeys()/studyKeys(). Se o app passar a gravar
 * um campo novo sem atualizar firestore.rules, a sincronização para de funcionar em silêncio — este teste avisa.
 * (O comportamento das regras foi testado no emulador do Firestore; as regras são publicadas à mão no console.)
 */
const raiz = process.cwd();
const regras = fs.readFileSync(path.join(raiz, 'firestore.rules'), 'utf8');
const sync = fs.readFileSync(path.join(raiz, 'src/app/core/sync.ts'), 'utf8');

const lista = (fn: string) => [...new RegExp(`function ${fn}\\(\\)\\s*\\{\\s*return \\[([^\\]]*)\\]`).exec(regras)![1].matchAll(/'(\w+)'/g)].map(m => m[1]);
/** chaves do objeto literal passado ao setDoc logo após o caminho indicado */
const gravados = (trecho: RegExp) => {
  const i = sync.search(trecho);
  const corpo = sync.slice(sync.indexOf('{', i) + 1, sync.indexOf('}', sync.indexOf('{', i)));
  return [...corpo.matchAll(/(\w+):/g)].map(m => m[1]);
};

describe('firestore.rules', () => {
  it('nega tudo por padrão e só aceita campos conhecidos', () => {
    expect(regras).toMatch(/match \/\{document=\*\*\}\s*\{\s*allow read, write: if false;/);
    expect(regras).toContain('keys().hasOnly(allowed)');
    expect(regras).toContain('affectedKeys().hasOnly(allowed)');
  });

  it('o perfil gravado pelo app cabe nas regras', () => {
    const campos = gravados(/doc\(db, 'users', user\.uid\),/);
    expect(campos).toContain('userId');
    expect(lista('profileKeys')).toEqual(expect.arrayContaining(campos));
  });

  it('o documento de estudo gravado pelo app cabe nas regras', () => {
    const campos = gravados(/'sync', DOC_ID\), \{/);
    expect(campos).toContain('progress');
    expect(lista('studyKeys')).toEqual(expect.arrayContaining(campos));
    expect(sync).toMatch(/DOC_ID = 'study-v\d+'/);
  });
});
