from lab import *
def actions(p,log):
 def step(label,op):
  log('action',label=label)
  try:
   op()
   wait_text(p)
   log('done',label=label)
  except Exception as e:
   log('problem',label=label,reason=str(e)[:250])
  p.wait_for_timeout(3400)
 def go(label):
  step(label,lambda:click(p,'^'+label+'$'))
 def write():
  edit=p.locator('dialog input[data-pole=dystans]:visible').first
  edit.click(timeout=5500);edit.fill('')
  edit.press_sequentially('7.313',delay=390)
  p.wait_for_timeout(8200)
  log('check',name='distance',ok=edit.input_value()=='7.313' and edit.evaluate("e=>e===document.activeElement"))
  minutes=p.get_by_label('Czas (minuty)',exact=True).filter(visible=True).first
  minutes.press_sequentially('43',delay=500)
  p.wait_for_timeout(6400)
  log('check',name='minutes',ok=minutes.input_value()=='43' and minutes.evaluate("e=>e===document.activeElement"))
 def scroll():
  p.mouse.wheel(0,525);p.wait_for_timeout(600)
 for name in ['Trening','Historia']:go(name)
 step('przewijanie',scroll)
 step('ponowne przewijanie',scroll)
 go('Społeczność')
 step('wpisy',scroll)
 go('Wiesław')
 def ask():
  f=p.get_by_role('textbox',name='Pytanie do Wiesława').first
  f.click(timeout=6000);f.press_sequentially('Co mam jutro w planie?',delay=130)
  p.wait_for_timeout(6300)
  log('check',name='question',ok=f.input_value()=='Co mam jutro w planie?' and f.evaluate("e=>e===document.activeElement"))
  click(p,'^(Zapytaj|Wyślij pytanie)$')
 step('pytanie',ask)
 go('Dzisiaj')
 step('formularz',lambda:click(p,'^Dodaj'))
 step('liczby',write)
 step('podgląd',lambda:click(p,'^Sprawdź bieg'))
 step('zapis',lambda:click(p,'^Zapisz bieg ręczny'))
 log('check',name='confirmation',ok='Bieg zapisany' in body(p))
