def do_pulpitu(p):
    # Nawigacja uruchamia pokaz() i ponownie pobiera dostęp i dane. Pełne wejście
    # zostaje dla nowej sesji, zmiany użytkownika oraz ekranów bez tej nawigacji.
    return p.evaluate("""() => {
        const b=document.querySelector('.sig-nawigacja:not([hidden]) button[data-cel=""],header button[data-pulpit]')
        if(!b || b.disabled || b.closest('[inert]') || document.querySelector('dialog[open]')) return false
        b.click()
        return true
    }""")
