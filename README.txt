Margonem CAPTCHA Solver (CDP only)

Uruchomienie:
1. py -m pip install -r requirements.txt
2. py server.py
3. chrome://extensions -> Tryb dewelopera -> Załaduj rozpakowane
4. Wskaż folder chrome_extension
5. Otwórz Gre

Działanie:
- serwer wypisuje logi tylko w CMD
- rozszerzenie wykrywa kapcze
- kliknięcia odpowiedzi i Potwierdzam idą przez CDP (chrome.debugger)

Uwaga:
- nie trzymaj otwartego DevTools na tej samej karcie podczas testu kapczy
- Chrome może pokazać informację o debugowaniu przez rozszerzenie
