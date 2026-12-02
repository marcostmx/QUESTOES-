/* Botão que gera o cartão de resultado em imagem e abre o menu de compartilhar do aparelho. */
import { useState } from 'react';
import { Share2 } from 'lucide-react';
import type { DadosCartao } from '../core/cartaoCompartilhar';
import { Button, toast } from '../ui';

export function BotaoCompartilhar({ dados, texto, rotulo = 'Compartilhar', variant = 'secondary', className }: {
  dados: DadosCartao; texto?: string; rotulo?: string; variant?: 'primary' | 'secondary' | 'ghost'; className?: string;
}) {
  const [ocupado, setOcupado] = useState(false);
  return (
    <Button
      variant={variant} className={className} disabled={ocupado} icon={<Share2 className="size-4" />}
      onClick={async () => {
        setOcupado(true);
        try {
          const { compartilharCartao } = await import('../core/cartaoCompartilhar');
          const r = await compartilharCartao(dados, texto);
          if (r === 'baixou') toast('Imagem salva. Agora é só postar ou mandar no WhatsApp.');
        } catch {
          toast('Não foi possível gerar a imagem.');
        } finally {
          setOcupado(false);
        }
      }}
    >
      {rotulo}
    </Button>
  );
}
