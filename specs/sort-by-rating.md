# Sort the list by rating

Product rules are in `PRD.md`. This spec covers only the order of the media list.

## Goal

A person can see their best-rated or worst-rated items first, without losing any item from the list.

## Behaviour

"Newest first" means most recently added first. The feature is ready when:

### Order

- Without `sort`, the list is newest first, as before.
- `GET /media?sort=rating_desc` sorts by rating from 5 to 1, and `GET /media?sort=rating_asc` from 1 to 5. These are the only two values of `sort`.
- Items without a rating come after all rated items, in both directions.
- Items with the same rating are newest first, in both directions. Items without a rating are also newest first among themselves.

### Filter and pages

- Sorting works together with the status filter and pages. The filter applies first, then the whole result is sorted, then it is split into pages.
- Sorting does not change the total number of items or pages.
- While the list does not change, going through all pages shows every item exactly once.
- The sorted list contains only the user's own items.

### Errors

- An invalid `sort` returns `400`, and the error names the parameter. These are all invalid:
  - an unknown field or direction;
  - a field without a direction: `sort=rating`;
  - an empty value;
  - `sort` given more than once, even with the same value.

## Edge cases

- **Completed item without a rating:** it is in the group without a rating, together with planned and in-progress items.
- **No rated items in the result**, for example with `status=planned`: the request succeeds and the list is newest first.
- **Unknown parameter name:** it is ignored, as before.

## Out of scope

- Sorting by other fields, such as title, completion date or type.
- A `sort` value for the newest-first order. The user gets this order by leaving `sort` out.
- Sorting by several fields chosen by the user.
- Filtering by rating.
- Filtering by type. It is a separate task in `ROADMAP.md`.
- Saving the chosen order for the user.
- Changes to the rating rules.

## Open questions

None.
