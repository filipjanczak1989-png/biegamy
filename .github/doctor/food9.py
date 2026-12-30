"""Porównanie odczytu EAN w izolacji. Żadne zapytanie do dostawcy nie wychodzi."""
from state import laboratory,ready,expect
import subprocess as sp,re,sys
assert sp.check_output(['git','rev-parse','HEAD'],text=True).strip()==sys.argv[1]
assert not sp.check_output(['git','status','--porcelain'])
code=sp.check_output(['git','show','51cdcf41e515ffefafd384bf5efecb4c2ace77b0:nutrition.html'],text=True)
with laboratory() as p:
    tab=p.context.new_page()
    tab.add_script_tag(content="""
        window.SB_FN_URL='http://127.0.0.1';
        const sb={auth:{getSession:async()=>({data:{session:{}}})}};
        const showToast=()=>{}, showProductConfirm=x=>window.confirmed=x;
        window.fetch=async (url,opts)=>{
          window.req=[url,JSON.parse(opts.body)];
          return {ok:true,json:async()=>({product:{display_name:'Test',kcal_per_100:44}})}
        }
        """+re.search(r'async function lookupBarcode\(barcode\).*?\n}',code,re.S)[0])
    ean='0000000000000'
    tab.evaluate('x=>lookupBarcode(x)',ean)
    route,payload=tab.evaluate('req')
    assert route.endswith('/food-search-off') and payload==dict(mode='barcode',barcode=ean)
    assert tab.evaluate('confirmed.kcal_per_100g')==44
    print('51cdcf41 • EAN → food-search-off → 44 kcal/100 g. Odpowiedź syntetyczna.',flush=True)
    tab.close()
    p.set_viewport_size(dict(width=390,height=844))
    link=p.locator('.sig-nawigacja,.sig-menu').get_by_role('button',name='Dziennik żywieniowy',exact=True).first
    if not link.is_visible():p.locator('.sig-rozwin').click()
    link.click()
    ready(p)
    search=p.get_by_label('Szukaj produktu lub składnika').first
    search.wait_for()
    p.locator('select:has(option[value="produktyB"])').first.select_option('produktyB')
    search.fill('Agrest')
    results=p.locator('[data-biblioteka]').first
    expect(results).to_contain_text('Agrest')
    print(sys.argv[1],results.inner_text()[:145],flush=True)
    search.fill(ean)
    expect(results).not_to_contain_text('Agrest')
    print('EAN w bibliotece:',results.inner_text()[:130],flush=True)
