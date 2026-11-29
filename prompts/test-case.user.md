Requirement:

{{requirement}}

Generate exactly {{positive}} positive, {{negative}} negative and {{edge}} edge test cases.
Focus area: {{focus}}

Example of ONE test case in the correct style (it is for a different feature, do not reuse it):
{
  "id": "TC-001",
  "title": "Search with exact product name returns that product",
  "type": "positive",
  "priority": "P1",
  "preconditions": ["Product 'Blue Mug' exists in the catalog"],
  "steps": ["Open the catalog page", "Type 'Blue Mug' in the search box", "Press Enter"],
  "expected": "The results list shows 'Blue Mug' as the first item",
  "traceTo": "Searching by exact product name returns that product"
}
