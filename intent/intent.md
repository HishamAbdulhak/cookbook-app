# Personal cookbook app

- **Author:** Hisham
- **Date:** 22 December 2026
- **Status:** Approved by Hisham, 22 December 2026

## Problem

Existing cookbook apps get in the way of cooking from your own recipes:

- Many are not visually appealing.
- Some charge a subscription once you save more than a set number of recipes.
- They are bloated. They recommend recipes the user never added and fill the screen with distractions.

Hisham cooks and bakes often, finds most recipes on recipe websites, and often changes the portions.

## Proposed outcome

A private cookbook that holds only the recipes its owner added, with no recipe limit, ads or suggestions. It works on the owner's phone and tablet. It is first a tool Hisham really uses, and second a portfolio piece. If the two conflict, daily use wins.

### Version one, step 1

"Shall" means required.

| ID | Requirement |
|---|---|
| R1 | A user shall be able to create an account with an email and password, and reset a forgotten password by email. |
| R2 | A user's recipes shall appear on both their phone and their tablet. |
| R3 | A user shall be able to add a recipe from a recipe website link, by pasting text, or by typing. |
| R4 | If a link import fails or is incomplete, the app shall keep the link and let the user paste or type the rest. |
| R5 | A user shall be able to edit and delete their recipes. |
| R6 | A user shall be able to search their recipes. |
| R7 | A user shall be able to change the servings, and the app shall scale the ingredient amounts. It does not adjust baking time or pan size. |
| R8 | The app shall convert cups to grams and grams to cups for a built-in list of the 20 to 30 most common ingredients, such as flour, sugar and butter. |
| R9 | Converted amounts shall be marked approximate, with the original amount available. If an ingredient is not on the list, the app shall leave the amount unchanged and say so. |
| R10 | The screen shall stay on while the user is cooking from a recipe. |
| R11 | Without internet, a user shall be able to open, add (by pasting or typing), edit, scale and convert recipes. Changes sync when the device reconnects. Link import needs internet. |
| R12 | If the same recipe was edited on two devices before syncing, the most recent edit shall win. The app shall show the user both versions and let them keep the losing edit as a separate copy. |
| R13 | A user shall be able to delete their account and everything stored with it. |
| R16 | A recipe shall contain a title, ingredients, steps and servings. It can also have a photo, cooking time, source link, and a meal tag (breakfast, lunch, dinner or dessert), all optional. |
| R17 | After a link import, the app shall show the imported recipe so the user can fix it before saving. |
| R18 | A user shall be able to restore a deleted recipe for 30 days. |
| R19 | A user shall be able to download all their recipes as PDF. |
| R20 | The app shall convert oven temperatures between Celsius and Fahrenheit. |
| R21 | The app shall warn the user when they import a link they have already saved. |

### Version one, step 2

| ID | Requirement |
|---|---|
| R14 | On Android, a user shall be able to set a cooking timer that alerts them with a sound when it ends, including while the device is locked or another app is open. The alert is the app's only notification. |
| R15 | A user shall be able to group recipes into their own categories, in addition to the meal tag in R16. |

### After version one

- **Next, if cheap:** favourites, personal notes on a recipe, sending one recipe to someone.
- **Later:** adding recipes from photos (OCR), an Android phone version, shopping list, meal planning.

### Not part of this app

Ratings, chef profiles, "most popular" lists, recommended recipes, public profiles, public feeds, ads, recipe-limit subscriptions, and notifications other than the timer.

Importing from TikTok, Instagram or YouTube is not in version one.

### How we will know it worked

Hisham uses the app for one month after step 2. Version one succeeds if:

1. Hisham cooks from it at least twice a week.
2. No recipes are lost.
3. Hisham does not go back to the old way of saving recipes.
4. At least 8 of 10 links from Hisham's usual recipe websites import without fixing the ingredients or steps.

Strangers get access after this month.

## Affected users and systems

| Who or what | How they are affected |
|---|---|
| Hisham | Main user. Design decisions are made for Hisham first. Adds, views and cooks from recipes on the phone, and uses the tablet for its bigger screen. |
| Strangers | Get their own private cookbook after the one-month test. Nobody can see anyone else's recipes. |
| iPhone | Uses the app as a mobile web app. |
| Android tablet | Uses the app as an installable Android app (APK). This is the priority Android version. |
| Recipe websites | The app reads a recipe from a page when the user gives it a link. |

## Constraints

- **Cost:** running the app must be free. If strangers outgrow the free limits, cap sign-ups instead of paying.
- **People and time:** one developer, on a side project worked on frequently, with no deadline.
- **Privacy:** store only what the account needs (email and password, with the password stored securely) and the user's recipes. No tracking.
- **Platforms:** a mobile web app for iPhone and an APK for Android tablet. If the same APK also works on Android phones with little extra work, include them.
- **Timer:** Android only. A web app cannot offer a reliable timer on a locked iPhone, so iPhone users set one with Siri or the Clock app. The iPhone version does not show a timer.
- **Order:** finish step 1 before starting step 2.
- **Technology:** not chosen yet. That belongs to the spec.
- **Look:** the visual design is decided later. The inspiration images are a starting point for style only, not for features.

## Open questions

To answer in the spec:

1. Which 10 recipe links will be used to test importing?
2. Which 20 to 30 ingredients are on the conversion list, and where do their weights come from?
3. What does the clash warning look like? A device that is offline cannot know about a clash until it reconnects, so the warning has to appear at sync. Can the user save the losing edit first?
4. What wins if both edits came from the same kind of device, such as two phones?
5. What happens if a recipe is deleted on one device and edited on the other?
6. Can an iPhone web app keep recipes offline and the screen on reliably enough for R10 and R11? This is the biggest technical risk, so test it with a small prototype first.
7. Which free services cover accounts, syncing and password reset emails, and what are their limits?
8. How do strangers get the APK? A store listing may cost money.
9. Do imported recipes need the source link shown, and may they include the website's photo? This matters more once recipes can be sent to someone.
10. Is a PDF enough as a backup? The app cannot easily read recipes back in from a PDF, so restoring a whole cookbook may need a second file type.
11. Does the PDF download (R19) produce one file for the whole cookbook or one per recipe?
12. Can a recipe have more than one meal tag?
