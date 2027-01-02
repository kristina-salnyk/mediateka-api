# mediateka-api: product requirements

## Product

A REST API where a person keeps a personal list of books, movies, series and games: what they plan, what they are in the middle of, and what they have completed.

This is a learning project. Users are created to test the product. Each user is one person with their own list. There is no frontend.

## Main features

- **Account:** register, log in, log out, and get the current user.
- **Media list:** add, view, edit and delete items.
- **Browsing:** list items page by page, filter them by type and status, and sort them by rating.
- **Progress:** mark an item as planned, in progress or completed, and rate completed items.

## Business rules

### Confirmed by the product owner

- Users do not see each other's items.
- Only completed items have a rating.
- The list shows the newest items first, unless the user asks to sort it by rating.
- The user can sort the list by rating in both directions. Items without a rating always come last. Items with the same rating are ordered newest first.
- The user can filter the list by one type at a time. The type filter works together with the status filter, sorting and pages.

### Current behaviour, taken from the code

The product owner has not confirmed these rules. Rules marked "(open)" have a question in the next section.

Items:

- An item has a title (1 to 100 characters), a type (`book`, `movie`, `series` or `game`) and a status (`planned`, `in_progress` or `completed`).
- A new item is `planned` if the user does not give a status.
- An item can move from any status to any other status. (open)
- A rating is an integer from 1 to 5. It is optional for a completed item.
- A rating can be changed but not removed while the item stays completed. (open)
- The server sets the completion date when an item becomes completed. The user cannot set it. (open)
- When an item leaves `completed`, its rating and completion date are deleted. If it is completed again, it gets a new date and no previous rating. (open)
- Deletion is permanent. (open)
- Another user's item is reported as not found.

List:

- The user can filter the list by status.
- A page has 20 items by default and 100 at most.

Accounts:

- One account per email. Letter case in the email does not matter.
- A password has at least 8 characters and at most 72 bytes in UTF-8. The limit applies at registration.
- Registration also logs the user in.
- A session lasts 7 days from login and is not extended by use.
- A user can have several sessions. Logout ends only the current one.

## Open questions

- When an item leaves `completed`, should its rating and completion date be lost permanently, or come back if it is completed again?
- Can the user set or correct the completion date? If so, are future dates allowed?
- Can the user remove a rating while the item stays completed?
- Does the list need search by title, or sorting by fields other than rating?
- Are three statuses enough, or is another one needed, for example "dropped"? Should some status changes be forbidden?
- Should deletion be permanent, or should the user be able to restore an item?
- Can a user have several items with the same title and type?
