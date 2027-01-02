# Filter the list by type

Product rules are in `PRD.md`. This spec covers only the type filter of the media list.

## Goal

A person can see only their books, movies, series or games, instead of looking for them in the whole list.

## Behaviour

The feature is ready when:

### Filter

- `GET /media?type=book` returns only items of that type. The values of `type` are `book`, `movie`, `series` and `game`, and a request accepts one of them.
- Without `type`, the list contains all types, as before.
- The filtered list contains only the user's own items.

### Status, order and pages

- `type` and `status` work together: an item must match both. `GET /media?type=book&status=completed` returns only completed books.
- The filters apply first, then the whole result is sorted, then it is split into pages.
- Without `sort`, the filtered list is newest first. With `sort`, it follows the rating order in `PRD.md`.
- The total number of items and pages counts only the items that match the filters.

### Errors

- An invalid `type` returns `400`, and the error names the parameter. These are all invalid:
  - an unknown type: `type=podcast`;
  - different letter case: `type=Book`;
  - an empty value: `type=`;
  - `type` given more than once, even with the same value.

## Edge cases

- **No matching items:** the request succeeds with `200`, an empty list, and zero total items and pages.
- **A page after the last page of the filtered list:** the request succeeds with `200` and no items, as before. The totals still count all matching items.
- **Invalid `type` that worked before:** the API used to ignore `type` and return `200`. Such a request now returns `400`.
- **Unknown parameter name**, for example `types=book`: it is ignored, as before, and the list contains all types.

## Out of scope

- Choosing several types in one request.
- Excluding a type, for example everything except games.
- New types, such as podcasts.
- Sorting by type.
- The number of items of each type in the response.
- Search by title and filtering by rating.
- Saving the chosen filter for the user.
- An error for unknown parameter names.

## Open questions

None.
