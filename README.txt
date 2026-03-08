Margonem CAPTCHA Solver (CDP only)

Uruchomienie:
1. py -m pip install -r requirements.txt
2. py server.py
3. chrome://extensions -> Tryb dewelopera -> Załaduj rozpakowane
4. Wskaż folder chrome_extension
5. Otwórz Margonem

Działanie:
- serwer wypisuje logi tylko w CMD
- rozszerzenie wykrywa captchę
- kliknięcia odpowiedzi i Potwierdzam idą przez CDP (chrome.debugger)

Uwaga:
- nie trzymaj otwartego DevTools na tej samej karcie podczas testu captchy
- Chrome może pokazać informację o debugowaniu przez rozszerzenie
