1-to-1 Chat UI Specification (WhatsApp-style)
1. Chat Screen Structure
1.1 Top App Bar (Header)

Left

Back navigation arrow

Center

Contact profile photo (circular, tappable)

Contact name

Optional subtitle:

“online”

“typing…”

“last seen at …”

Right

Voice call icon

Video call icon

Overflow menu (3 dots)

Behavior

Header remains visible during scroll (sticky).

Tapping profile opens contact info screen (outside scope).

2. Message List Area
2.1 Layout

Vertical, chronological list

Oldest at top, newest at bottom

Auto-scrolls to bottom on new incoming/outgoing messages unless user has scrolled up

2.2 Message Bubble Alignment

Outgoing (sent by user): right aligned

Incoming (received): left aligned

2.3 Bubble Styling

Rounded rectangle with tail pointing to sender side

Different background colors:

Outgoing: light green

Incoming: white / light gray

Max width ≈ 70–75% of screen

Supports multiline wrapping

3. Text Messages
3.1 Text Content

UTF-8 text

Emoji support

Line breaks preserved

URL auto-detection (clickable)

Phone numbers auto-detectable

No markdown rendering (plain text)

3.2 Time & Status Row (inside bubble)

Bottom-right of bubble

Shows:

Sent timestamp (HH:MM, local time)

Delivery status icon (outgoing only)

4. Message Delivery Indicators (Outgoing)
State	Icon	Meaning
Clock	⏳	Message not yet sent
Single tick (gray)	✓	Sent to server
Double tick (gray)	✓✓	Delivered to recipient
Double tick (blue)	✓✓ (blue)	Read by recipient

Rules

Blue ticks only if read receipts enabled (both sides)

Media read status tied to opening media, not bubble visibility

5. Replying to Messages (Quoted Reply)
5.1 UI

Swiping a message (left → right) opens reply mode

Reply preview appears above input box:

Sender name

Snippet of original message

Thumbnail if media

5.2 Behavior

Tapping quoted reply scrolls to original message

Original message highlighted briefly

Works for:

Text

Image

Video

Voice note

Documents

6. Message Input Area (Composer)
6.1 Components

Emoji button (optional, but present)

Text input field (multiline, auto-expanding)

Attachment (paperclip) button

Camera shortcut button

Microphone button (changes to Send icon when text exists)

6.2 Behavior

Text > 0 chars → mic becomes send arrow

Empty text → mic visible

Long messages scroll inside input box after max height

7. Attachments (Paperclip Menu)
7.1 Attachment Types
Type	UI Behavior
Image (Gallery)	Multi-select allowed
Video	Shows duration overlay
Camera	Opens camera
Document	Any file type
Audio file	Treated as media
Contact	Sends contact card
Location	Static map preview

(No stickers included by instruction.)

8. Image Messages
8.1 Sending

Image preview before sending

Optional caption text

Compression applied automatically

EXIF metadata stripped (privacy)

8.2 Display

Inline thumbnail in chat

Aspect ratio preserved

Tap → full-screen viewer

Pinch to zoom

8.3 Read Logic

Blue ticks after recipient opens image viewer

9. Video Messages
9.1 Sending

Duration visible

Optional caption

Automatic compression

Max size enforced (implementation-dependent)

9.2 Display

Inline video player

Play icon overlay

Auto-plays without sound initially

9.3 Read Logic

Blue ticks after video playback starts

10. Voice Messages (Voice Notes)
10.1 Recording

Hold mic button to record

Slide left to cancel

Release to send

Optional “lock” gesture for hands-free recording

10.2 Playback UI

Play/Pause button

Waveform visualization

Playback speed toggle (1x, 1.5x, 2x)

Timestamp (current / total)

10.3 Read Logic

Blue ticks after playback starts

11. Documents
11.1 Display

File icon

Filename

File size

File type label (PDF, DOCX, etc.)

11.2 Interaction

Tap to download

Progress indicator

Open with system viewer

12. One-Time View Messages
12.1 Image / Video

Marked with “1” icon

No preview after opening

Auto-deleted after viewed once

Cannot be saved, forwarded, starred

12.2 Read Behavior

Sender notified when opened

Screenshot detection may show warning (platform-dependent)

13. Voice Call (from Chat UI)
13.1 Initiation

Tap voice call icon in header

13.2 During Call (Minimized State)

Call can be minimized into floating pill

Chat remains usable

Call duration visible

Tap pill → return to full call UI

14. Video Call (from Chat UI)
14.1 Initiation

Tap video call icon

14.2 Minimized Video Call

Floating picture-in-picture window

Draggable across screen

Chat remains usable

Mute / camera toggle accessible

15. System Messages (Inline)

“Messages are end-to-end encrypted”

“Missed voice call”

“Missed video call”

“Voice call duration: XX:XX”

Centered, gray, non-bubble text.

16. Message Selection Mode
16.1 Activation

Long-press message

16.2 Actions Available

Delete (for me / for everyone)

Reply

Star

Copy (text only)

Info (delivery/read timestamps)

(No forwarding included as requested.)

17. Message Info Screen (Per Message)

Sent time

Delivered time

Read time

Recipient device state (implicit)

18. Encryption Indicator

Lock icon or banner at top

Informational only

No interaction

19. Scrolling & Performance Rules

Lazy loading older messages

Scroll position preserved on media load

No jump when keyboard opens

New message indicator if scrolled up

20. Edge Cases & Constraints

Messages fail → retry icon

Media download failures show retry

Offline mode queues outgoing messages

Timestamp grouping (messages close in time visually grouped)