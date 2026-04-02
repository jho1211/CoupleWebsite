# Couple App Idea

## Food Tab
- There will be a Mapbox map at the top of the page
- There list items will be below the Mapbox map
- There will be a list of restaurant that the user wants to visit or has already visited
- Each list item will be a rounded rectangle that has the name of the restaurant on top, followed by the google maps rating of the restaurant with number of reviews, and then followed by the address of the restaurant. If a user has already visited the restaurant, they will also see what the user's rating for the restaurant was
- Clicking on the list item for that restaurant will zoom in on that restaurant on the Mapbox map
- User clicks on a button to add a new restaurant at the top of their list which opens up a modal
- There will be a text box that prompts the user for the name of the restaurant
- User will be able to input the name of a restaurant and the server will use Google Places API to find the location of the restaurant and its address using the user's approximate location to make the search more accurate
- We will need to isolate the following details from the API response
    - Restaurant Name
    - Address
    - Google Reviews Rating
    - Number of Reviews
- User will see a modal where they can verify the details above about the restaurant and then manually edit any fields that are wrong
- After confirming the details by pressing a "CONFIRM" button, there will be a new marker added to the Mapbox map that shows the restaurant
- There will be two markers, one to indicate that a restaurant is unvisited (food icon) and one to indicate it is visited (food icon with checkmark in front). These icons will need to be manually generated. Use placeholders for now
- When a user visits the restaurant, they can go to their list and click a checkbox beside the list item to mark it as completed
- After marking as completed, a modal will open where the user can input the rating of the restaurant
- The mapbox marker will change to indicate that the user has visited that restaurant

## Spin the Wheel (FUTURE FEATURE)
- Can pick a random activity/restaurant to try based on what hasn’t been completed yet

# Technical stack:

## Frontend/Backend
- Astro + React
- MaterialUI (MUI) components
- ExpressJS backend with API routes that connect to MongoDB to execute CRUD operations
- Frontend is served statically through ExpressJS route

## Database
- MongoDB

## UX Design
**Overall Design**
- Sleek
- Modern
- Responsive
- Built for mobile viewing

**Color Palette**
-   #e6d7ff 	(230,215,255)
-	#e7d1ff 	(231,209,255)
-	#e1c4ff 	(225,196,255)
-	#d8b9ff 	(216,185,255)
-	#d2afff 	(210,175,255)

**Typography**
- TBD
