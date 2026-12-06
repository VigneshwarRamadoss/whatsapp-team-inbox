# WhatsApp Team Inbox

One business number. Every customer chat, routed to the right person.

> Simulated visual prototype. Nothing is sent to WhatsApp.

**Live demo:** https://vigneshwarramadoss.github.io/whatsapp-team-inbox/

## Watch how it works

[Watch the 80 second walkthrough](docs/how-it-works.mp4)

## The problem

Customers have to find the right staff member's personal number, and chats get lost when staff leave.

## How it works

```mermaid
flowchart TD
  A["Customer messages the business number"] --> B{"After hours?"}
  B -- Yes --> AH["After hours, so the bot replies and the chat is saved for morning"]
  B -- No --> C["Bot sends menu: 1 Sales, 2 Purchase, 3 Accounts, 4 Service, 5 Support, 6 Office"]
  C --> D["Customer picks a team"]
  D --> E{"Is anyone in that team online?"}
  E -- Yes --> F["Route to the least busy online person"]
  F --> G["Staff replies from the shared number"]
  G --> H["Every chat saved with who, when and what"]
  E -- No --> W["Bot says team is busy and retries when someone comes online"]
  W -.-> E
  G -.-> L["Staff leaves, so their chats move to a teammate and history is kept"]
```

## Features

- Single shared inbox for one business number
- Menu routing by team and least load
- Owner view of all chats
- Staff view of own chats
- Chat history saved (who, when, what)
- Staff reassignment with full history kept
- After-hours bot replies
- Invalid menu replies
- Inbox search
- Saved demo state with a Reset demo button

## Tech

Static HTML, CSS, and JavaScript. No backend. Demo state saved in the browser.

---

Designed and built by **The Dot**
