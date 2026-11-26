// Test if tree-view returns categories with children
const API_URL = "http://localhost:5000/api/v1/categories/tree-view";

fetch(API_URL)
  .then((res) => res.json())
  .then((data) => {
    if (data.success && data.data) {
      const categories = data.data.categories;
      console.log(`Total parent categories: ${categories.length}\n`);

      categories.forEach((cat) => {
        const childrenCount = cat.children?.length || 0;
        console.log(`${cat.name}: ${childrenCount} children`);
        if (childrenCount > 0) {
          cat.children.forEach((child) => {
            console.log(`  - ${child.name}`);
          });
        }
      });
    }
  })
  .catch((err) => console.error("Error:", err));
