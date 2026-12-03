# Adago Stay — wersja do akceptacji z 3 grudnia 2026 r.

## Podgląd i publikacja

Osobny plik Adago_Stay_Podglad.html służy do oglądania strony bez dostępu do sieci. Można w nim zmieniać język, oglądać galerie i wybierać terminy. Próba przejścia do płatności lub wysłania formularza pokazuje komunikat demonstracyjny.

Archiwum strony zawiera pliki przeznaczone do hostowania. Plik index.html i katalog assets znajdują się w katalogu głównym. Publikacja następuje po akceptacji właściciela, przez proces wdrożeniowy właściwy dla adagostay.pl. Po publikacji należy odświeżyć pamięć podręczną zmienionych stron w Cloudflare i sprawdzić, czy serwowany robots.txt wskazuje https://adagostay.pl/sitemap.xml.

## Kontrola wersji przed wdrożeniem

Z katalogu głównego projektu uruchom:

```bash
node scripts/validate-site.mjs
node scripts/validate-v21.mjs
```

Po zmianach w arkuszu źródłowym najpierw uruchom `node scripts/minify-css.mjs`. Grafika instrukcji dla gości pozostaje pod publicznym adresem /assets/img/instrukcja-obslugi-klamki.jpg.

## Rezerwacje i kontakt

1. Na telefonie otwórz kartę Gold. Wybierz przycisk sprawdzenia terminu, daty i cztery osoby. „Pokaż ceny za pobyt” prowadzi do pełnego kalendarza IdoBooking w tej samej karcie. Sprawdź dane po przejściu do kalendarza i po powrocie.
2. Przy czterech osobach wybierz Antracyt. Formularz powinien wyjaśnić limit dwóch gości i pozwolić zachować skład grupy przy wyborze Oazy lub Gold. Sprawdź tę ścieżkę również po odrzuceniu analityki. Przy wyłączonym JavaScript skorzystaj z odnośnika do pełnego kalendarza.
3. Na stronie kontaktowej wyślij uzgodnioną wiadomość testową bez terminu. W formularzu dla firm sprawdź dostarczenie dat, liczby osób i wymagań pobytu do właściwej skrzynki.
4. W środowisku testowym operatora dokończ rezerwację, sprawdź płatność, numer rezerwacji i e-mail potwierdzający. Ewentualna transakcja na produkcji wymaga uzgodnienia z właścicielem.
5. Zweryfikuj czeskie i ukraińskie tłumaczenia kalendarza oraz ekranu płatności w IdoBooking. Odnośniki i komunikaty na stronie Adago Stay są lokalizowane osobno.

## Pomiar po uruchomieniu

Strona po zgodzie na analitykę używa usługi GA4 G-CR12PM6B8M. Zdarzenie web_vital przesyła wskaźnik LCP, INP lub CLS wraz z wartością, oceną i identyfikatorem pomiaru, gdy przeglądarka udostępnia wynik.

Po stronie IdoBooking sprawdź konfigurację tej samej usługi GA4 i pomiaru między domenami. Dla uzgodnionej transakcji testowej sprawdź w GA4 jeden zakup z właściwym identyfikatorem transakcji, kwotą i walutą. Ocenę konwersji porównuj na podstawie zakończonych rezerwacji oraz liczby osób wchodzących do kalendarza.
