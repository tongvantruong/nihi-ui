<p align="center">
  <a href="https://ui.nihicode.com">
    <picture>
      <source media="(prefers-color-scheme: dark)" srcset="./.github/assets/banner-dark.webp">
      <source media="(prefers-color-scheme: light)" srcset="./.github/assets/banner-light.webp">
      <img alt="NiHi UI: mobile components that move like physical things, for Flutter and React Native. Free and open source, installed by your coding agent." src="./.github/assets/banner-light.webp" width="100%">
    </picture>
  </a>
</p>

<p align="center">
  <a href="./LICENSE"><img alt="License: MIT" src="https://img.shields.io/badge/license-MIT-16181d?style=flat-square"></a>
  <a href="https://ui.nihicode.com/docs/installation"><img alt="MCP server" src="https://img.shields.io/badge/MCP-ui.nihicode.com%2Fmcp-16181d?style=flat-square"></a>
  <img alt="121 free widgets" src="https://img.shields.io/badge/free%20widgets-121-e8593b?style=flat-square">
  <img alt="42 more on the site" src="https://img.shields.io/badge/more%20on%20the%20site-42-c2371a?style=flat-square">
  <img alt="Flutter 3" src="https://img.shields.io/badge/Flutter-3-02569b?style=flat-square">
  <img alt="React Native" src="https://img.shields.io/badge/React%20Native-Expo-087ea4?style=flat-square">
  <img alt="No dependencies" src="https://img.shields.io/badge/dependencies-Flutter%20SDK%20only-2e7d32?style=flat-square">
</p>

<p align="center">
  <a href="https://ui.nihicode.com/docs/"><b>Docs</b></a>
  &nbsp;·&nbsp;
  <a href="https://ui.nihicode.com/flutter/components/"><b>Components</b></a>
  &nbsp;·&nbsp;
  <a href="#install"><b>Install</b></a>
  &nbsp;·&nbsp;
  <a href="https://ui.nihicode.com/docs/ai"><b>AI and MCP</b></a>
</p>

<p align="center">
  Last updated December 26, 2026 · 121 free widgets · 42 more free on the site
</p>

NiHi UI is a library of UI components for mobile apps with spring motion built
in, for **Flutter** and **React Native**, with more frameworks to come. Ask your
coding agent for one and it writes the source into your project: you own the
file, and there is no NiHi UI package to add.

This repository holds the free source for both frameworks:
`registry/flutter/` (Dart) and `registry/react-native/` (TypeScript). Each page on
[ui.nihicode.com](https://ui.nihicode.com/flutter/components/) has a Flutter / React Native switch
with its code.

- **121 free widgets**, from buttons and form fields to charts, sheets and media
- **One theme.** Every widget reads the same `NiHiTheme` for color, radius, springs and haptics, in light and dark
- **Motion with a reason.** Springs you can interrupt mid-flight, and a reduced motion path for every animation
- **Accessible.** Semantics, keyboard support and text scaling throughout
- **No NiHi UI package.** Flutter widgets depend only on the Flutter SDK; React Native components on Reanimated, Gesture Handler, react-native-svg, expo-clipboard, expo-haptics and expo-blur
- **Made for AI tools.** An MCP server, `llms.txt` and Markdown docs for every widget

Every widget has a live demo at [ui.nihicode.com](https://ui.nihicode.com/flutter/components/).

## Showcase

Recorded live from [ui.nihicode.com](https://ui.nihicode.com). Some of these are
[on the site only](#more-on-the-site) and are not in this repository.

<table>
<tr>
<td width="50%" valign="top">
<a href="https://ui.nihicode.com/flutter/components/credit_card_form"><picture>
<source media="(prefers-color-scheme: dark)" srcset="./.github/assets/showcase/credit_card_form-dark.webp">
<img alt="Credit Card Form: A drawn card that fills in as people type and turns over for the security code, with real number checks." src="./.github/assets/showcase/credit_card_form-light.webp" width="100%">
</picture></a>
<br><a href="https://ui.nihicode.com/flutter/components/credit_card_form"><b>Credit Card Form</b></a><br>
<sub>A drawn card that fills in as people type and turns over for the security code, with real number checks.</sub>
</td>
<td width="50%" valign="top">
<a href="https://ui.nihicode.com/flutter/components/voice_recorder_button"><picture>
<source media="(prefers-color-scheme: dark)" srcset="./.github/assets/showcase/voice_recorder_button-dark.webp">
<img alt="Voice Recorder Button: Hold the mic to record a voice note, slide left to throw it away, or slide up to lock and keep talking hands-free." src="./.github/assets/showcase/voice_recorder_button-light.webp" width="100%">
</picture></a>
<br><a href="https://ui.nihicode.com/flutter/components/voice_recorder_button"><b>Voice Recorder Button</b></a><br>
<sub>Hold the mic to record a voice note, slide left to throw it away, or slide up to lock and keep talking hands-free.</sub>
</td>
</tr>
<tr>
<td width="50%" valign="top">
<a href="https://ui.nihicode.com/flutter/components/coach_marks"><picture>
<source media="(prefers-color-scheme: dark)" srcset="./.github/assets/showcase/coach_marks-dark.webp">
<img alt="Coach Marks: A guided tour that darkens the screen and moves a spotlight from one real element to the next." src="./.github/assets/showcase/coach_marks-light.webp" width="100%">
</picture></a>
<br><a href="https://ui.nihicode.com/flutter/components/coach_marks"><b>Coach Marks</b></a><br>
<sub>A guided tour that darkens the screen and moves a spotlight from one real element to the next.</sub>
</td>
<td width="50%" valign="top">
<a href="https://ui.nihicode.com/flutter/components/paywall"><picture>
<source media="(prefers-color-scheme: dark)" srcset="./.github/assets/showcase/paywall-dark.webp">
<img alt="Paywall: A subscription screen with a living aurora header, features that spring in, plans to pick and the renewal terms stores ask for." src="./.github/assets/showcase/paywall-light.webp" width="100%">
</picture></a>
<br><a href="https://ui.nihicode.com/flutter/components/paywall"><b>Paywall</b></a><br>
<sub>A subscription screen with a living aurora header, features that spring in, plans to pick and the renewal terms stores ask for.</sub>
</td>
</tr>
<tr>
<td width="50%" valign="top">
<a href="https://ui.nihicode.com/flutter/components/notification_stack"><picture>
<source media="(prefers-color-scheme: dark)" srcset="./.github/assets/showcase/notification_stack-dark.webp">
<img alt="Notification Stack: Lock screen style grouped notifications. They rest as a stack with cards peeking behind, fan open into a list on tap, and swipe away one by one." src="./.github/assets/showcase/notification_stack-light.webp" width="100%">
</picture></a>
<br><a href="https://ui.nihicode.com/flutter/components/notification_stack"><b>Notification Stack</b></a><br>
<sub>Lock screen style grouped notifications. They rest as a stack with cards peeking behind, fan open into a list on tap, and swipe away one by one.</sub>
</td>
<td width="50%" valign="top">
<a href="https://ui.nihicode.com/flutter/components/spring_reorder_list"><picture>
<source media="(prefers-color-scheme: dark)" srcset="./.github/assets/showcase/spring_reorder_list-dark.webp">
<img alt="Spring Reorder List: A short list whose rows lift, tilt with your speed and spring out of the way as you drag one past them." src="./.github/assets/showcase/spring_reorder_list-light.webp" width="100%">
</picture></a>
<br><a href="https://ui.nihicode.com/flutter/components/spring_reorder_list"><b>Spring Reorder List</b></a><br>
<sub>A short list whose rows lift, tilt with your speed and spring out of the way as you drag one past them.</sub>
</td>
</tr>
<tr>
<td width="50%" valign="top">
<a href="https://ui.nihicode.com/flutter/components/spring_carousel"><picture>
<source media="(prefers-color-scheme: dark)" srcset="./.github/assets/showcase/spring_carousel-dark.webp">
<img alt="Spring Carousel: Cards that turn toward you as they reach the middle. Throw them and they land on a card at the speed you gave them." src="./.github/assets/showcase/spring_carousel-light.webp" width="100%">
</picture></a>
<br><a href="https://ui.nihicode.com/flutter/components/spring_carousel"><b>Spring Carousel</b></a><br>
<sub>Cards that turn toward you as they reach the middle. Throw them and they land on a card at the speed you gave them.</sub>
</td>
<td width="50%" valign="top">
<a href="https://ui.nihicode.com/flutter/components/delivery_tracker"><picture>
<source media="(prefers-color-scheme: dark)" srcset="./.github/assets/showcase/delivery_tracker-dark.webp">
<img alt="Delivery Tracker: Order or trip progress with a drawn route, a courier dot that springs along it, a live ETA and steps that check off." src="./.github/assets/showcase/delivery_tracker-light.webp" width="100%">
</picture></a>
<br><a href="https://ui.nihicode.com/flutter/components/delivery_tracker"><b>Delivery Tracker</b></a><br>
<sub>Order or trip progress with a drawn route, a courier dot that springs along it, a live ETA and steps that check off.</sub>
</td>
</tr>
<tr>
<td width="50%" valign="top">
<a href="https://ui.nihicode.com/flutter/components/spin_wheel"><picture>
<source media="(prefers-color-scheme: dark)" srcset="./.github/assets/showcase/spin_wheel-dark.webp">
<img alt="Spin Wheel: A wheel that is thrown with the finger, clicks past its pointer and lands where you decided." src="./.github/assets/showcase/spin_wheel-light.webp" width="100%">
</picture></a>
<br><a href="https://ui.nihicode.com/flutter/components/spin_wheel"><b>Spin Wheel</b></a><br>
<sub>A wheel that is thrown with the finger, clicks past its pointer and lands where you decided.</sub>
</td>
<td width="50%" valign="top">
<a href="https://ui.nihicode.com/flutter/components/day_schedule"><picture>
<source media="(prefers-color-scheme: dark)" srcset="./.github/assets/showcase/day_schedule-dark.webp">
<img alt="Day Schedule: A calendar day where events can be dragged to a new time and stretched, snapping to a quarter of an hour." src="./.github/assets/showcase/day_schedule-light.webp" width="100%">
</picture></a>
<br><a href="https://ui.nihicode.com/flutter/components/day_schedule"><b>Day Schedule</b></a><br>
<sub>A calendar day where events can be dragged to a new time and stretched, snapping to a quarter of an hour.</sub>
</td>
</tr>
</table>

<sub>Photos in the demos from <a href="https://unsplash.com/license">Unsplash</a>. Globe colors from NASA's public domain Blue Marble.</sub>

## Install

**1. Connect your agent** to the MCP server, then ask for a widget by name:

```sh
claude mcp add --transport http nihi-ui https://ui.nihicode.com/mcp
```

> [!TIP]
> Try: *"Add the NiHi UI slide_to_confirm to the checkout screen."* The agent writes
> the widget and the theme into `lib/components/nihi_ui/`.

Cursor, Windsurf and VS Code: see [Installation](https://ui.nihicode.com/docs/installation).
For React Native, say so in the request, e.g. *"Add the NiHi UI slide_to_confirm to
this React Native app."* New to coding? Follow a beginner guide for
[React Native](https://ui.nihicode.com/docs/first-app) or [Flutter](https://ui.nihicode.com/docs/first-app-flutter).

**2. Or copy the files by hand.**

- Flutter: put `registry/flutter/theme/nihi_theme.dart` and the widget from
  `registry/flutter/free/` under `lib/components/nihi_ui/`, keeping the folders.
- React Native: put `registry/react-native/theme/nihi_theme.tsx` and the component
  from `registry/react-native/free/` under `src/components/nihi-ui/`, keeping the folders.

**3. Add the theme.** Flutter, in your `MaterialApp`:

```dart
MaterialApp(
  theme: ThemeData(extensions: [NiHiTheme.light]),
  darkTheme: ThemeData(brightness: Brightness.dark, extensions: [NiHiTheme.dark]),
)
```

React Native: wrap your app in `<NiHiThemeProvider theme={nihiLight}>` from `nihi_theme.tsx` (`nihiDark` for dark mode).

Change the accent, radius or springs in one place with `NiHiTheme.light.copyWith(...)`.
See [Theming](https://ui.nihicode.com/docs/theming).

## Widgets

<details>
<summary><b>Foundation</b> · 6</summary>

| Widget | What it does |
| --- | --- |
| [NiHi UI Theme](https://ui.nihicode.com/flutter/components/nihi_theme) | ThemeExtension holding the colors, radii, spring physics and haptics setting shared by every NiHi UI component. |
| [Anchored Popup](https://ui.nihicode.com/flutter/components/anchored_popup) | Opens any content next to the element that was tapped, flips to stay on screen and grows out of its anchor. |
| [Arrow Key Group](https://ui.nihicode.com/flutter/components/arrow_key_group) | Wrap a row, list or grid of buttons so arrow keys move between them, Home and End jump to the ends, and typing a letter jumps to the item that starts with it. |
| [Glass](https://ui.nihicode.com/flutter/components/glass) | Frosted glass behind any floating surface: blurs what is behind it, tints it and lights its edge. Follows the theme's glass switch, so one setting restyles every component that uses it. |
| [Pressable](https://ui.nihicode.com/flutter/components/pressable) | Makes anything tappable with a spring press, a focus ring, keyboard activation, haptics and correct button semantics. |
| [Spring Builder](https://ui.nihicode.com/flutter/components/spring_builder) | Rebuilds its child with a value that springs to every new target, keeping its speed when the target changes halfway. |

</details>

<details>
<summary><b>Overlays</b> · 5</summary>

| Widget | What it does |
| --- | --- |
| [Action Sheet](https://ui.nihicode.com/flutter/components/action_sheet) | A short list of actions that rises from the bottom, with a separate cancel button and swipe to dismiss. |
| [Morph Dialog](https://ui.nihicode.com/flutter/components/morph_dialog) | A dialog that grows out of the element that opened it and collapses back into it, on one interruptible spring. |
| [Popover Menu](https://ui.nihicode.com/flutter/components/popover_menu) | A dropdown menu of actions that springs out of its button, with icons, dividers, checks and destructive rows. |
| [Spring Alert](https://ui.nihicode.com/flutter/components/spring_alert) | A centered alert that asks one question and pops in with a bounce, with an icon and clear buttons. |
| [Spring Tooltip](https://ui.nihicode.com/flutter/components/spring_tooltip) | A small label with an arrow that pops up on tap, hover or focus and points at its target. |

</details>

<details>
<summary><b>Charts</b> · 8</summary>

| Widget | What it does |
| --- | --- |
| [Activity Heatmap](https://ui.nihicode.com/flutter/components/activity_heatmap) | A calendar of small squares whose shade shows how much happened each day, filling in as a wave. |
| [Activity Rings](https://ui.nihicode.com/flutter/components/activity_rings) | Up to three nested rings that race to their goals and keep going past 100%. |
| [Bar Chart](https://ui.nihicode.com/flutter/components/bar_chart) | Bars that grow one after another and show their exact value when touched. |
| [Donut Chart](https://ui.nihicode.com/flutter/components/donut_chart) | A ring of shares that opens clockwise, with a legend that highlights its part when tapped. |
| [Gauge](https://ui.nihicode.com/flutter/components/gauge) | A half circle with a needle that swings to its value and overshoots a little, over colored zones. |
| [Sparkline](https://ui.nihicode.com/flutter/components/sparkline) | A tiny line without axes that draws itself and marks the latest value. |
| [Split Bar](https://ui.nihicode.com/flutter/components/split_bar) | One bar divided into colored parts with a legend, whose borders slide when the amounts change. |
| [Spring Line Chart](https://ui.nihicode.com/flutter/components/spring_line_chart) | A line chart you scrub. The crosshair glides between points, and the lines bend into their new shape when the data changes. |

</details>

<details>
<summary><b>Navigation</b> · 12</summary>

| Widget | What it does |
| --- | --- |
| [Alphabet List](https://ui.nihicode.com/flutter/components/alphabet_list) | A contact list with sticky letters and an A to Z strip that bulges under the finger. |
| [Collapsing Header](https://ui.nihicode.com/flutter/components/collapsing_header) | A large title that shrinks into the app bar while scrolling, over a picture that stretches when pulled. |
| [Command Palette](https://ui.nihicode.com/flutter/components/command_palette) | Type a few letters to run anything. The highlight glides between results, the panel resizes to fit, and commands can open further lists. |
| [Onboarding Pager](https://ui.nihicode.com/flutter/components/onboarding_pager) | Welcome pages with parallax artwork, page dots and a button that changes on the last page. |
| [Page Dots](https://ui.nihicode.com/flutter/components/page_dots) | Page dots where the current one becomes a pill that follows the finger between pages. |
| [Question Grid](https://ui.nihicode.com/flutter/components/question_grid) | A grid of numbered cells for jumping between questions, showing which are answered, flagged and current. The current cell springs up as you move. |
| [Scroll Tab Bar](https://ui.nihicode.com/flutter/components/scroll_tab_bar) | Scrollable tabs whose underline stretches like elastic between labels and keeps the open tab in view. |
| [Split Pane](https://ui.nihicode.com/flutter/components/split_pane) | Two panes with a handle between them that you drag to share the space. Let go and it springs to the nearest stop, keeping the speed of your flick. |
| [Spring Drawer](https://ui.nihicode.com/flutter/components/spring_drawer) | A side menu that pushes the page aside, tilting and rounding it, and follows a swipe both ways. |
| [Spring Nav Bar](https://ui.nihicode.com/flutter/components/spring_nav_bar) | A bottom navigation bar whose highlight stretches to the new tab and unfolds its label. |
| [Spring Tabs](https://ui.nihicode.com/flutter/components/spring_tabs) | A segmented tab bar whose indicator stretches toward the new tab, then snaps its tail in behind it. |
| [Step Indicator](https://ui.nihicode.com/flutter/components/step_indicator) | Named steps joined by a line that fills as each one is finished and ticked off. |

</details>

<details open>
<summary><b>Buttons</b> · 12</summary>

| Widget | What it does |
| --- | --- |
| [Async Button](https://ui.nihicode.com/flutter/components/async_button) | Runs a task and shows it in place, shrinking to a spinner and then a check mark, or a shake when it fails. |
| [Button Group](https://ui.nihicode.com/flutter/components/button_group) | Related actions in one capsule, where the pressed segment widens and its neighbors make room. |
| [Copy Button](https://ui.nihicode.com/flutter/components/copy_button) | Copies text to the clipboard and turns into a check mark to confirm it. |
| [FAB Toolbar](https://ui.nihicode.com/flutter/components/fab_toolbar) | A floating action button that stretches sideways into a toolbar of actions, and folds back into a button. |
| [Hold Button](https://ui.nihicode.com/flutter/components/hold_button) | A button for risky actions that fills while you hold it and springs back if you let go early. |
| [Like Button](https://ui.nihicode.com/flutter/components/like_button) | A heart that fills with a bounce and a burst of dots, next to a count that rolls. |
| [Scroll FAB](https://ui.nihicode.com/flutter/components/scroll_fab) | A floating action button that folds its label away while the page scrolls down and unfolds on the way up. |
| [Slide to Confirm](https://ui.nihicode.com/flutter/components/slide_to_confirm) | A handle that must be dragged across its track, for actions that should never happen by accident. |
| [Split Button](https://ui.nihicode.com/flutter/components/split_button) | A main action with a chevron that opens its alternatives in a menu. |
| [Spring Button](https://ui.nihicode.com/flutter/components/spring_button) | A button with four styles, three sizes, icons and a loading state that keeps its width. |
| [Icon Button](https://ui.nihicode.com/flutter/components/spring_icon_button) | A round icon button that can switch between two icons with a small spring turn. |
| [Theme Toggle](https://ui.nihicode.com/flutter/components/theme_toggle) | A sun that slides behind a shadow and becomes a moon, for switching between light and dark. |

</details>

<details>
<summary><b>Media</b> · 2</summary>

| Widget | What it does |
| --- | --- |
| [Audio Visualizer](https://ui.nihicode.com/flutter/components/audio_visualizer) | Equalizer bars, in a row or a ring, that jump with the audio level and fall back slowly. |
| [Image Compare](https://ui.nihicode.com/flutter/components/image_compare) | Two pictures on top of each other with a handle that wipes between before and after. |

</details>

<details>
<summary><b>Effects</b> · 11</summary>

| Widget | What it does |
| --- | --- |
| [Aurora Background](https://ui.nihicode.com/flutter/components/aurora_background) | Large soft lights that drift slowly behind content and take their colors from your theme. |
| [Confetti](https://ui.nihicode.com/flutter/components/confetti) | A burst of paper that tumbles, slows down in the air and falls out of view. |
| [Fireworks](https://ui.nihicode.com/flutter/components/fireworks) | Rockets that climb, burst into sparks and fall away under gravity, fired on demand or on their own. |
| [Glow Border](https://ui.nihicode.com/flutter/components/glow_border) | A rainbow border that flows around its child while an AI is thinking, and calms to a thin line when it is done. |
| [Heart Burst](https://ui.nihicode.com/flutter/components/heart_burst) | Double-tap anywhere on a post to like it, and a heart pops up under your finger, tilts and floats away. |
| [Marquee](https://ui.nihicode.com/flutter/components/marquee) | An endless row that glides sideways, can be dragged and thrown, and stops while touched. |
| [Shimmer Text](https://ui.nihicode.com/flutter/components/shimmer_text) | Text with a soft light passing through it, for work that is still going on. |
| [Snowfall](https://ui.nihicode.com/flutter/components/snowfall) | Snow that drifts down over any screen, with near flakes larger and faster than far ones. |
| [Text Morph](https://ui.nihicode.com/flutter/components/text_morph) | Changes one text into another by moving the letters they share and fading the rest. |
| [Text Reveal](https://ui.nihicode.com/flutter/components/text_reveal) | A headline whose words rise into place one after another. |
| [Typing Text](https://ui.nihicode.com/flutter/components/typing_text) | Streams text in as if it were being typed, following live updates from an assistant. |

</details>

<details>
<summary><b>Inputs</b> · 19</summary>

| Widget | What it does |
| --- | --- |
| [Autocomplete Field](https://ui.nihicode.com/flutter/components/autocomplete_field) | A text field with suggestions that unfold underneath and mark the letters that match. |
| [Dial Knob](https://ui.nihicode.com/flutter/components/dial_knob) | A round knob that turns with the finger and lights up the marks it passes. |
| [Elastic Slider](https://ui.nihicode.com/flutter/components/elastic_slider) | A slider that thickens under the finger and stretches like rubber when dragged past either end. |
| [Expanding Search](https://ui.nihicode.com/flutter/components/expanding_search) | A search icon that springs open into a full search field with focus and keyboard, then folds back when you are done. |
| [Inline Edit](https://ui.nihicode.com/flutter/components/inline_edit) | Text that becomes a field where it stands, with save and cancel sliding in beside it. |
| [Keyboard Toolbar](https://ui.nihicode.com/flutter/components/keyboard_toolbar) | A bar that rides on top of the keyboard with shortcuts for the field being typed in, previous and next buttons, and Done. It slides up with the keyboard. |
| [Message Composer](https://ui.nihicode.com/flutter/components/message_composer) | A chat input that grows with its text and swaps the microphone for a send button as soon as there is something to send. |
| [Money Input](https://ui.nihicode.com/flutter/components/money_input) | A large centered amount that groups its thousands and pops in each new digit. |
| [Morph Select](https://ui.nihicode.com/flutter/components/morph_select) | A select field that grows into its own list of options, keeping the chosen one under your finger. |
| [Number Pad](https://ui.nihicode.com/flutter/components/number_pad) | A large in-app keypad for codes and amounts, with a delete key that repeats while held. |
| [Password Field](https://ui.nihicode.com/flutter/components/password_field) | A password field with a reveal button and a strength meter that names what is still missing. |
| [Pin Input](https://ui.nihicode.com/flutter/components/pin_input) | Boxes for a one-time code. Digits pop in as you type or paste, and a wrong code shakes. |
| [Range Slider](https://ui.nihicode.com/flutter/components/range_slider_field) | Two handles on one track that push each other along, with an optional histogram behind them. |
| [Ruler Slider](https://ui.nihicode.com/flutter/components/ruler_slider) | A ruler that glides under a fixed needle with real momentum and always stops on a mark. |
| [Search Field](https://ui.nihicode.com/flutter/components/search_field) | A search pill that shrinks to make room for a cancel button on focus and clears with one tap. |
| [Signature Pad](https://ui.nihicode.com/flutter/components/signature_pad) | Draws ink that gets thinner as the finger moves faster, with undo and clear. |
| [Spring Text Field](https://ui.nihicode.com/flutter/components/spring_text_field) | A text field whose label floats up on focus and whose error slides in with a shake. |
| [Tag Input](https://ui.nihicode.com/flutter/components/tag_input) | Turns typed words into chips that pop in, and removes them with a tap or backspace. |
| [Wheel Picker](https://ui.nihicode.com/flutter/components/wheel_picker) | One or more rolling columns that click from item to item, for times, dates and units. |

</details>

<details>
<summary><b>Display</b> · 18</summary>

| Widget | What it does |
| --- | --- |
| [Avatar Stack](https://ui.nihicode.com/flutter/components/avatar_stack) | Overlapping avatars that fan out when tapped, with a counter for everyone who doesn't fit. |
| [Count Badge](https://ui.nihicode.com/flutter/components/count_badge) | A small counter on the corner of an icon that pops whenever its number grows. |
| [Countdown](https://ui.nihicode.com/flutter/components/countdown) | Days, hours, minutes and seconds in tiles whose digits drop in as time runs out. |
| [Device Frame](https://ui.nihicode.com/flutter/components/device_frame) | A phone with a metal rim, glass glare and a dynamic island, wrapped around any screen for showcases and onboarding. |
| [Empty State](https://ui.nihicode.com/flutter/components/empty_state) | A friendly placeholder for empty screens, with a gently floating icon and one clear action. |
| [Expandable Text](https://ui.nihicode.com/flutter/components/expandable_text) | Long text that is cut after a few lines and unrolls smoothly with "Read more". |
| [Loading Dots](https://ui.nihicode.com/flutter/components/loading_dots) | Three dots that hop in a wave, for short waits inside buttons, bubbles and lists. |
| [Progress Bar](https://ui.nihicode.com/flutter/components/progress_bar) | A bar that springs to every new value, or runs back and forth while the amount is unknown. |
| [Progress Ring](https://ui.nihicode.com/flutter/components/progress_ring) | A ring that fills with a spring around a number, icon or avatar. |
| [Pulse Dot](https://ui.nihicode.com/flutter/components/pulse_dot) | A dot that sends out rings, for things that are live right now. |
| [QR Code](https://ui.nihicode.com/flutter/components/qr_code) | A QR code drawn from any text, with rounded modules that sweep in from the corner. Encodes on the device with no package. |
| [Rolling Number](https://ui.nihicode.com/flutter/components/rolling_number) | A number whose digits roll like an odometer, up when it grows and down when it shrinks. |
| [Skeleton](https://ui.nihicode.com/flutter/components/skeleton) | Placeholder shapes with one shared band of light that sweeps across all of them together. |
| [Avatar](https://ui.nihicode.com/flutter/components/spring_avatar) | A round photo that falls back to colored initials, with a presence dot and an optional story ring. |
| [Stat Card](https://ui.nihicode.com/flutter/components/stat_card) | One key figure that counts up, with its change against the last period and a small trend line. |
| [Status Pill](https://ui.nihicode.com/flutter/components/status_pill) | A short status with a colored dot whose width springs when the word changes. |
| [Streak Flame](https://ui.nihicode.com/flutter/components/streak_flame) | A habit streak counter with a flame that grows and flickers as the count rises, and cools to a grey ember at zero. |
| [Ticket Stub](https://ui.nihicode.com/flutter/components/ticket_stub) | A cinema ticket with punched notches and a perforated stub that tears off with a drag, like at the door. |

</details>

<details>
<summary><b>Lists</b> · 8</summary>

| Widget | What it does |
| --- | --- |
| [Chat Thread](https://ui.nihicode.com/flutter/components/chat_thread) | Message bubbles that join into groups, spring in from the sender's side and show when someone is typing. |
| [Pull to Refresh](https://ui.nihicode.com/flutter/components/pull_to_refresh) | Pulling a list stretches a drop that lets go and spins while new content loads. |
| [Settings Group](https://ui.nihicode.com/flutter/components/settings_group) | Rows in one rounded card with icons, values, switches and chevrons, for settings screens. |
| [Sortable Table](https://ui.nihicode.com/flutter/components/sortable_table) | A table whose rows glide to their new places when a column header is tapped. |
| [Spring Accordion](https://ui.nihicode.com/flutter/components/spring_accordion) | Sections that spring open and closed, pushing the ones below them along. |
| [Swipe Action Tile](https://ui.nihicode.com/flutter/components/swipe_action_tile) | A list row that slides aside to reveal actions, or runs the first one with a long swipe. |
| [Timeline](https://ui.nihicode.com/flutter/components/timeline) | Events along a line that draws itself down to the current one, which gives off a soft pulse. |
| [Tree View](https://ui.nihicode.com/flutter/components/tree_view) | Nested folders that open with a spring, with guide lines that show what belongs where. |

</details>

<details>
<summary><b>Selection</b> · 12</summary>

| Widget | What it does |
| --- | --- |
| [Choice Chips](https://ui.nihicode.com/flutter/components/choice_chips) | Filter chips for one or several choices, whose check mark pushes the text aside with a spring. |
| [Color Swatches](https://ui.nihicode.com/flutter/components/color_swatches) | Round color choices with a ring that springs around the picked one. |
| [Icon Picker](https://ui.nihicode.com/flutter/components/icon_picker) | A grid of icons to choose one from, such as a category for an expense. The chosen icon fills with its color and pops. |
| [Mood Picker](https://ui.nihicode.com/flutter/components/mood_picker) | Five drawn faces from awful to great, where the picked one grows and its mouth bends into place. |
| [Quantity Stepper](https://ui.nihicode.com/flutter/components/quantity_stepper) | Minus and plus around a number that rolls up or down, repeating faster while a button is held. |
| [Radio Cards](https://ui.nihicode.com/flutter/components/radio_cards) | Plan or option cards where a thick outline moves to the picked card. |
| [Spring Checkbox](https://ui.nihicode.com/flutter/components/spring_checkbox) | A checkbox whose mark draws itself, with a label, an optional description and a mixed state. |
| [Spring Radio Group](https://ui.nihicode.com/flutter/components/spring_radio_group) | A list of options where one can be picked and the dot slides from the old choice to the new one. |
| [Star Rating](https://ui.nihicode.com/flutter/components/star_rating) | Stars that fill one after another as a finger slides over them, with half stars for showing averages. |
| [Tactile Switch](https://ui.nihicode.com/flutter/components/tactile_switch) | An on/off switch whose thumb stretches under the finger, carries fling velocity and squashes against the end of its track. |
| [Todo Item](https://ui.nihicode.com/flutter/components/todo_item) | A task row whose text is struck through by a line that draws itself when the task is done. |
| [Week Strip](https://ui.nihicode.com/flutter/components/week_strip) | A swipeable row of days, a week at a time, with a pill that springs to the picked day and dots on busy days. |

</details>

<details>
<summary><b>Cards</b> · 4</summary>

| Widget | What it does |
| --- | --- |
| [Expandable Card](https://ui.nihicode.com/flutter/components/expandable_card) | A card that opens in place to show its details and turns its chevron over. |
| [Flip Card](https://ui.nihicode.com/flutter/components/flip_card) | A card with two sides that turns over with real depth and follows a sideways drag. |
| [Surface Card](https://ui.nihicode.com/flutter/components/surface_card) | A plain card for grouping content, with an optional title row. Tappable cards press down on a spring and keep correct button semantics. |
| [Tilt Card](https://ui.nihicode.com/flutter/components/tilt_card) | A card that leans toward the finger or cursor, with a glare that moves across it. |

</details>

<details>
<summary><b>Feedback</b> · 4</summary>

| Widget | What it does |
| --- | --- |
| [Inline Banner](https://ui.nihicode.com/flutter/components/inline_banner) | An information, success, warning or error message that unfolds in the page and can be dismissed. |
| [Reaction Picker](https://ui.nihicode.com/flutter/components/reaction_picker) | Long-press a message and a bar of emoji springs out above it. Slide across to choose, let go to pick. |
| [Success Check](https://ui.nihicode.com/flutter/components/success_check) | A circle that bounces in and draws its check mark, for the moment something is done. |
| [Toast Stack](https://ui.nihicode.com/flutter/components/toast_stack) | Short messages that pile up at the bottom edge, fan out on hover or tap, and can be flung away. |

</details>

<details>
<summary><b>Planning</b> · 1</summary>

| Widget | What it does |
| --- | --- |
| [Range Calendar](https://ui.nihicode.com/flutter/components/range_calendar) | Drag across days to pick a range. The highlight stretches after your finger and flows from week to week. |

</details>

## More on the site

**42 more complex widgets** are free for now on [ui.nihicode.com](https://ui.nihicode.com/flutter/components/):
boards, calendars, players, wallets, maps and charts. Your agent fetches them over the
MCP server like any other, with no key needed.

<details>
<summary><b>All 42 of them</b></summary>

| Widget | What it does |
| --- | --- |
| [Advent Calendar](https://ui.nihicode.com/flutter/components/advent_calendar) | A grid of little doors that swing open on their hinges, one a day, and shake when it is too early. |
| [Candlestick Chart](https://ui.nihicode.com/flutter/components/candlestick_chart) | Stock and crypto prices with pinch or button zoom, momentum panning and a crosshair on long press. |
| [Chapter Scrubber](https://ui.nihicode.com/flutter/components/chapter_scrubber) | A podcast seek bar split into chapters that grows when grabbed, shows the chapter under your finger, and snaps to chapter starts. |
| [Coach Marks](https://ui.nihicode.com/flutter/components/coach_marks) | A guided tour that darkens the screen and moves a spotlight from one real element to the next. |
| [Context Menu](https://ui.nihicode.com/flutter/components/context_menu) | A long press lifts the item out of the page, blurs everything behind it and attaches a menu. |
| [Credit Card Form](https://ui.nihicode.com/flutter/components/credit_card_form) | A drawn card that fills in as people type and turns over for the security code, with real number checks. |
| [Day Schedule](https://ui.nihicode.com/flutter/components/day_schedule) | A calendar day where events can be dragged to a new time and stretched, snapping to a quarter of an hour. |
| [Delivery Tracker](https://ui.nihicode.com/flutter/components/delivery_tracker) | Order or trip progress with a drawn route, a courier dot that springs along it, a live ETA and steps that check off. |
| [Dot Globe](https://ui.nihicode.com/flutter/components/dot_globe) | A dotted world you can spin and throw. Arcs travel between places, and picking one turns the globe to face it. |
| [Flip Clock](https://ui.nihicode.com/flutter/components/flip_clock) | A split-flap countdown whose digits fall over in 3D, with a shadow sweeping across each flap as it turns. |
| [Floating Player](https://ui.nihicode.com/flutter/components/floating_player) | A picture-in-picture mini player you drag anywhere. Thrown, it flies on and springs into the nearest corner; flicked off an edge, it goes away. |
| [Flow Canvas](https://ui.nihicode.com/flutter/components/flow_canvas) | An endless canvas of connected nodes. Drag one and its wires swing after it, pinch to zoom, pull from a port to connect. |
| [Gift Box](https://ui.nihicode.com/flutter/components/gift_box) | A wrapped box that wobbles when touched, then pops its lid off in a burst of light as the gift rises out. |
| [Greeting Card](https://ui.nihicode.com/flutter/components/greeting_card) | A folded card that opens like a book in 3D, with light falling across the pages as the cover turns. |
| [Jiggle Grid](https://ui.nihicode.com/flutter/components/jiggle_grid) | A home screen style grid. Long-press and the tiles start to jiggle; drag one to a new place and the others spring out of its way. |
| [Kanban Board](https://ui.nihicode.com/flutter/components/kanban_board) | Cards tilt as you carry them, columns open a gap, and everything else springs out of the way. |
| [Lucky Envelope](https://ui.nihicode.com/flutter/components/lucky_envelope) | A red envelope whose flap swings open with a tap, letting a gift card slide up with a sparkle. |
| [Lunar Calendar Page](https://ui.nihicode.com/flutter/components/lunar_calendar_page) | A tear-off calendar page with the lunar date and its can-chi names, torn away with a flick to reach the next day. |
| [Magic Plus](https://ui.nihicode.com/flutter/components/magic_plus) | A floating plus button you can tap, or drag into a list, where rows part to make room for a new item at that spot. |
| [Notification Stack](https://ui.nihicode.com/flutter/components/notification_stack) | Lock screen style grouped notifications. They rest as a stack with cards peeking behind, fan open into a list on tap, and swipe away one by one. |
| [Paywall](https://ui.nihicode.com/flutter/components/paywall) | A subscription screen with a living aurora header, features that spring in, plans to pick and the renewal terms stores ask for. |
| [Photo Viewer](https://ui.nihicode.com/flutter/components/photo_viewer) | A thumbnail grid that opens photos from where they sit, with paging, pinch and double tap zoom, and a drag to dismiss. |
| [Player Sheet](https://ui.nihicode.com/flutter/components/player_sheet) | A mini player that grows into a full screen as it is pulled up, moving the cover and title along the way. |
| [Price Histogram](https://ui.nihicode.com/flutter/components/price_histogram) | A two-thumb price range over a bar histogram. Bars outside the range fade, and the count updates live. |
| [Radar Chart](https://ui.nihicode.com/flutter/components/radar_chart) | Two overlapping shapes across several qualities, which bulge out from the center and morph between data. |
| [Scratch Card](https://ui.nihicode.com/flutter/components/scratch_card) | A foil that is rubbed off with the finger and dissolves once enough of it is gone. |
| [Seat Map](https://ui.nihicode.com/flutter/components/seat_map) | A cinema or plane plan with free, taken and picked seats, where picked seats pop and a limit is enforced. |
| [Shutter Button](https://ui.nihicode.com/flutter/components/shutter_button) | A camera shutter that sinks under the thumb, snaps a photo on tap and records video while held, with a ring filling up. |
| [Sleep Dial](https://ui.nihicode.com/flutter/components/sleep_dial) | A 24-hour ring with a bedtime and a wake handle. The arc between them is the sleep window, with the total in the middle. |
| [Sleep Stages](https://ui.nihicode.com/flutter/components/sleep_stages) | A night of sleep as a glowing stepped line through awake, REM, light and deep, scrubbed with a finger to see each moment. |
| [Speed Dial](https://ui.nihicode.com/flutter/components/speed_dial) | A floating button that opens into labelled actions, each springing out a beat after the last. |
| [Spin Wheel](https://ui.nihicode.com/flutter/components/spin_wheel) | A wheel that is thrown with the finger, clicks past its pointer and lands where you decided. |
| [Spring Bottom Sheet](https://ui.nihicode.com/flutter/components/spring_bottom_sheet) | A modal sheet with snap points that follows the finger, hands scrolling over to its content and settles with the release velocity. |
| [Spring Carousel](https://ui.nihicode.com/flutter/components/spring_carousel) | Cards that turn toward you as they reach the middle. Throw them and they land on a card at the speed you gave them. |
| [Spring Reorder List](https://ui.nihicode.com/flutter/components/spring_reorder_list) | A short list whose rows lift, tilt with your speed and spring out of the way as you drag one past them. |
| [Story Viewer](https://ui.nihicode.com/flutter/components/story_viewer) | Full-screen stories with progress segments, tap to skip, hold to pause and automatic advance. |
| [String Lights](https://ui.nihicode.com/flutter/components/string_lights) | A sagging wire of glowing bulbs that twinkle in patterns and swing when you pluck them. |
| [Swipe Deck](https://ui.nihicode.com/flutter/components/swipe_deck) | A stack of cards you throw left or right. They tilt from where you grab them, keep their speed, and come back on undo. |
| [Voice Orb](https://ui.nihicode.com/flutter/components/voice_orb) | A liquid orb in your accent color that breathes while idle and swells and ripples with the voice level. |
| [Voice Recorder Button](https://ui.nihicode.com/flutter/components/voice_recorder_button) | Hold the mic to record a voice note, slide left to throw it away, or slide up to lock and keep talking hands-free. |
| [Wallet Stack](https://ui.nihicode.com/flutter/components/wallet_stack) | Cards tucked into each other like a wallet. A tapped card slides out on top while the others drop away. |
| [Waveform Player](https://ui.nihicode.com/flutter/components/waveform_player) | A voice message with a waveform that can be scrubbed, whose bars swell around the playhead. |

</details>

Their source is not in this repository, and is not MIT licensed. Everything here stays free and MIT licensed.

## Contributing

Bug reports and widget ideas are welcome in the [issues](../../issues). This
repository is published from the main NiHi UI source, so fixes land in the next
release rather than through a merge here.

To check the code yourself:

```sh
flutter pub get
flutter analyze
```

## License

[MIT](./LICENSE) © 2026 NiHi Code
