import {isRunType} from '../../supabase/functions/_shared/reguly-treningow.mjs'
import {wymagaj} from './reguly.mjs'

// Oryginalny typ zostaje w dzienniku. Dla licznika biegów bez osobnej
// kategorii stosujemy klasę „inny” (bez punktów za spokojny, tempo i interwały).
export function typBiegu(z){
  if(z.typTreningu===undefined)return z.dostawca==='fit'?'Wybieganie':'Spokojny'
  const t=z.typTreningu
  if(isRunType(t))return t
  if(t==='Spokojny bieg')return 'Spokojny'
  if(t==='Długi bieg')return 'Długi'
  wymagaj(['Rytmy','Bieg ciągły','Podbiegi','Fartlek','Trening mieszany'].includes(t))
  return 'Wybieganie'
}
