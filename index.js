import express from "express";
const app = express();
const port = 3000;

app.set("view engine", "ejs");
app.use(express.urlencoded({ extended: true }));


var posts = [];
var index = 1;

app.use(express.static("public"));

// Homepage 
app.get("/", (req, res) => 
{
    const selectedTag = req.query.tagSearch;

    var shownPosts = posts;


    //checks if it has a tag to search for
    if (selectedTag) 
    {
        shownPosts = posts.filter
        (
            (post) => post.sortTag === selectedTag
        );
    }

    res.render("index", 
    {
        posts: shownPosts,
        selectedTag: selectedTag,
    });
    
});

app.post("/posts", (req, res) => 
{
    //Build the new post
    const newPost = 
    {
        id: index++,
        title: req.body.title,
        author: req.body.author,
        createdAt: new Date().toLocaleString(),
        sortTag: req.body.sortTag,
        content: req.body.content
        
    };
    //Add new post to the storage array
    posts.push(newPost);
    //refreshes page
    res.redirect("/");
});
//Delete post functiton
app.post("/posts/:id/delete", (req, res) => 
{
    //turns ID into a number it can work with instead of a string
    const postId = Number(req.params.id);
    posts = posts.filter((post) => post.id !== postId);
    //reload the page
    res.redirect("/");
});

//Open post editor
app.get("/posts/:id/edit", (req, res) => 
{
    const postId = Number(req.params.id);

    const post = posts.find((post) => post.id === postId);

    res.render("edit", { post });
});

//Save edited post
app.post("/posts/:id/edit", (req, res) => 
{
    //turns ID into a number it can work with instead of a string
    const postId = Number(req.params.id);
    
    const post = posts.find((post) => post.id === postId);
    
    post.title = req.body.title;
    post.sortTag = req.body.sortTag;
    post.content = req.body.content;
    //reload the page
    res.redirect("/");
});

// Start the server on port 3000
app.listen(port, () => 
{
    console.log(`Server running on port:${port}`);
});