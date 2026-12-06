import fs from 'fs';
import path from 'path';
import { describe, expect, it } from 'vitest';

// lê o arquivo como texto: os termos e a política precisam identificar o controlador (LGPD, art. 9º)
const src = fs.readFileSync(path.join(__dirname, 'LegalPage.tsx'), 'utf8');
const resp = /RESPONSAVEL = \{ nome: '([^']*)', contato: '([^']*)' \}/.exec(src);

describe('Termos e Privacidade: dados do controlador', () => {
  it('nome e e-mail preenchidos, sem campos a preencher', () => {
    expect(resp).not.toBeNull();
    const [, nome, contato] = resp!;
    expect(nome.trim().split(/\s+/).length).toBeGreaterThanOrEqual(2);
    expect(contato).toMatch(/^[^\s@]+@[^\s@]+\.[a-z]{2,}$/i);
    expect(src).not.toMatch(/\[(preencher|razão social|e-mail de contato)\]|__NOME__|__EMAIL__/);
  });
  it('não publica CPF', () => {
    expect(src).not.toMatch(/\d{3}\.?\d{3}\.?\d{3}-?\d{2}/);
  });
});
