# <img src="web/icons/icon-192.png" width="36" height="36" alt="" align="top"> پنج گنج نظامی · The five books of Nizami

<div dir="rtl">

**حکیم نظامی گنجوی** (سدهٔ ششم هجری) بزرگ‌ترین داستان‌سرای بزمی زبان فارسی است. پنج منظومهٔ او را «خمسه» یا «پنج گنج» می‌خوانند.

> ای نام تو بهترین سرآغاز  
> بی‌نام تو نامه کی کنم باز

در این برنامه متن کامل هر پنج کتاب را، همراه با **داستان‌های نامدار به زبان ساده، نوشته و شنیدنی**، **نگاره‌هایی از نسخه‌های خطی کهن** و **فرهنگ فارسی معین** می‌یابید.

</div>

**Nizami of Ganja** (12th century) is the great master of the Persian romance in verse. His five long poems are called the Khamsa, or the Five Treasures.

This app has all five books complete in the original Persian, with their famous scenes retold in simple words and told aloud, pictures from old manuscripts, and the **Moein dictionary**. It starts in Persian; the interface and the scenes are in Persian and English. The poems themselves are not translated.

[![Built with JavaScript](https://img.shields.io/badge/built%20with-JavaScript-F7DF1E?logo=javascript&logoColor=black)](https://developer.mozilla.org/docs/Web/JavaScript)
[![Tools in Python](https://img.shields.io/badge/tools-Python-3776AB?logo=python&logoColor=white)](assets/tools/README.md)
[![Installable web app](https://img.shields.io/badge/installable-PWA-5A0FC8?logo=pwa&logoColor=white)](https://web.dev/explore/progressive-web-apps)
[![Visitors](https://hits.sh/github.com/jmazyar/Nizami.svg?label=visitors&color=10204f)](https://hits.sh/github.com/jmazyar/Nizami/)

<p align="center">
  <a href="https://jmazyar.github.io/Nizami/"><img alt="Open in your browser" height="52" src="https://img.shields.io/badge/Open%20in%20your%20browser-10204F?style=for-the-badge&logo=googlechrome&logoColor=white"></a>
  <a href="https://jmazyar.github.io/Nizami/#/install"><img alt="Install the app" height="52" src="https://img.shields.io/badge/Install%20the%20app-8F1F43?style=for-the-badge&logo=pwa&logoColor=white"></a>
</p>

<p align="center">
  <img src="assets/screenshots/home.webp" height="300" alt="The first page: five arches with old miniatures, one for each book">
  <img src="assets/screenshots/phone.webp" height="300" alt="The death of Farhad on a phone, under a miniature of the 16th century">
</p>
<p align="center">
  <img src="assets/screenshots/khosrow.webp" height="260" alt="A page of Khosrow and Shirin in a slim frame of roses and birds">
  <img src="assets/screenshots/haft.webp" height="260" alt="The tale of the red dome in a red frame">
</p>

## The books

| Book | Sections | Couplets | Its pages |
| --- | --- | --- | --- |
| Makhzan al-Asrar, The Treasury of Mysteries · مخزن‌الاسرار | 60 | 2,258 | a garden at night with nightingales |
| Khosrow and Shirin · خسرو و شیرین | 121 | 6,249 | roses and pairs of birds |
| Layli and Majnun · لیلی و مجنون | 46 | 3,653 | palms along a river in the desert |
| Haft Peykar, The Seven Beauties · هفت پیکر | 38 | 5,090 | tulips in seven colours |
| Eskandarnameh, The Book of Alexander · اسکندرنامه (Sharafnameh and Kheradnameh) | 113 | 10,491 | cypresses along a river with fish |

In the Haft Peykar, seven princesses tell King Bahram seven tales under seven domes. The pages of each tale have the colour of its dome, from black on Saturday to white on Friday.

Long lists and long sections are divided into pages. Swipe, use the arrow keys, or choose a number.

## The scenes

**Scenes** retells 47 famous scenes and tales in simple words: Farhad at Mount Bisotun, Majnun among the animals, Fitna and the ox, the seven domes, the Water of Life. Each quotes the couplets of Nizami and leads to their place in the poem.

42 of them have pictures from old manuscripts, and most of these several, by different masters: point at a small one or touch it to see it large. The app names the source of each. A scene for which no free picture was found has none.

## Listen

All 47 stories are also told aloud, in Persian and English: about an hour in each language. Tap **Listen to the story** or **Listen to all**. The player stays while you read other pages, and goes on when the app is in the background or the screen is locked. Its list has all stories, and the choices: what follows a story, shuffle, the speed, and a time after which it stops.

## The dictionary

Tap any word of a poem to see its meaning in Persian. The search page looks words up in the complete Moein dictionary (about 36,000 entries) and shows where they stand in the five books. It also finds titles, in Persian or English.

## Open it

Open [jmazyar.github.io/Nizami](https://jmazyar.github.io/Nizami/). To keep it like an app, with its own icon and offline use, tap **Install the app** on the first page. If your browser does not install it from there:

- **Android (Chrome):** menu **⋮ → Install app** or **Add to Home screen**.
- **iPhone and iPad (Safari):** **Share → Add to Home Screen**.
- **Windows, macOS, Linux (Chrome or Edge):** the install icon in the address bar.

After the first visit the app also opens without internet (about 20 MB). A story you have listened to and a painting you have seen are kept too.

## Sources

- **Poems:** the five books as they stand on [Ganjoor](https://ganjoor.net/nezami/5ganj).
- **Scenes:** written for this app with AI (Claude) from Nizami’s text, as were the English titles and the English meanings of the quoted verses.
- **Pictures:** pages of old manuscripts from Wikimedia Commons, the Walters Art Museum and the Metropolitan Museum, in the public domain or CC0, cropped for this app. The app names the source of each one, and [pages.json](assets/tools/pictures/pages.json) has them all.
- **Voices of the stories:** synthetic, recorded on GitHub by the [Record the voices](.github/workflows/voices.yml) workflow. English: Michael, a voice of [Kokoro](https://huggingface.co/hexgrad/Kokoro-82M), Apache 2.0. Persian: [Khadijah](https://huggingface.co/mah92/Khadijah-FA_EN-Matcha-TTS-Model), CC0.
- **Page patterns:** drawn for this app as SVG, by a [small program](assets/tools/patterns/make.py) written with AI (Claude).
- **Dictionary:** the Persian dictionary of Mohammad Moein, from a [data set](https://huggingface.co/datasets/Maani/MoeinPersi-Fa) that its publisher marks as CC0. Small words, old forms and names that it lacks were added for this app.
- **Fonts:** Alegreya, Alegreya Sans, Noto Nastaliq Urdu and Vazirmatn, under the [SIL Open Font License](web/fonts/OFL.txt).

Sister apps: [Hafez](https://github.com/jmazyar/Hafez), [Saadi](https://github.com/jmazyar/Saadi) and the [Shahnameh](https://github.com/jmazyar/Shahnameh).

## Support

If you like the app, you can support it through [GitHub Sponsors](https://github.com/sponsors/jmazyar) or [PayPal](https://paypal.me/JMazyar).

## License

The app, its patterns and the retellings are under the [MIT License](LICENSE). The poems of Nizami are in the public domain. The manuscript pictures and the fonts have their own terms, named above.
