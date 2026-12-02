# WashLink Design System (`DESIGN.md`)

**Direction:** Crisp Laundry Ticket & Addis Daylight  
A clean, high-legibility service utility built around digital-receipt clarity and real-time order tracking—no multi-stop gradients, no decorative blobs, no emoji UI icons.

## Palette
| Token | Hex | Role |
|---|---|---|
| `canvas` | `#F5F6F4` | App background |
| `surface` | `#FFFFFF` | Cards, sheets, inputs (`1px #E2E6E1` border) |
| `surfaceSubtle` | `#EFF1EE` | Secondary chips, inset panels |
| `ink` | `#111815` | Primary headings & body text |
| `muted` | `#5A6560` | Subtitles, metadata, timestamps |
| `brand` | `#0B6E4F` | Primary CTAs, active tab, key prices & totals |
| `brandTint` | `#E8F3EE` | Active/selected surface tint |
| `amber` | `#B45309` | Pending / in-progress status |
| `sky` | `#0369A1` | Delivery / transit status |
| `danger` | `#DC2626` | Errors, cancellation, destructive actions |

## Typography
- **Family:** `Plus Jakarta Sans` (`400`, `500`, `600`, `700`) loaded via `@expo-google-fonts/plus-jakarta-sans`.
- **Tabular numbers:** Apply `tabular-nums` to all `ETB` prices, order IDs, item counts, and OTP inputs.

## Layout & Chrome Rules
- **Headers:** Clean `#FFFFFF` or `#F5F6F4` top bars with left-aligned titles and a `1px #E2E6E1` bottom hairline—never full-bleed multi-stop gradient banners.
- **Buttons:** Solid `#0B6E4F` primary CTAs (disabled `#CBD2CC`), immediate press feedback (`activeOpacity={0.85}`), zero artificial `setTimeout` delays.
- **Icons:** Use `lucide-react-native` or `@expo/vector-icons` consistently—never emojis as UI icons.
