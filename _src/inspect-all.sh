S="C:/Users/Busin/.claude/skills/synced/1dbd045b-489b-4cec-9e63-dae185763ab9_2f1d7f3d-ff7f-4347-9226-8067fa4f4c26/design-taste-frontend"
PAGES=${PAGES:-"index votre-agence nos-prestations nos-references nos-references/operations-d-amenagement nos-references/equipement-et-immobilier nos-references/conduite-de-projet-et-accompagnement-operationnel nos-references/formation contact"}
WIDTHS=${WIDTHS:-"1440 768 390"}
for p in $PAGES; do
  u="http://127.0.0.1:8765/$p/index.html"; [ "$p" = index ] && u="http://127.0.0.1:8765/index.html"
  n=$(echo $p | tr '/' '_')
  for w in $WIDTHS; do
    r=$(timeout 230 node "$S/scripts/inspect.mjs" "$u" --out .taste-skill/$n-$w --widths $w 2>&1)
    echo "== $p @$w: $(echo "$r" | grep RESULT)"
    echo "$r" | grep -E "^\s+\[" | grep -v -E "no-footage|font-not-dealt" | cut -c1-230
  done
done
