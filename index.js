import express from "express";
import session from "express-session";
import db from "./db.js";
const app = express();
const port = 3000;

app.set("view engine", "ejs");
app.use(express.urlencoded({ extended: true }));
app.use(express.static("public"));

//Old variables from before DB
//var posts = [];
//var index = 1;


app.use(session({secret: "blog-app-secret", resave: false, saveUninitialized: false}));



// Homepage 

/*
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
*/

app.get("/", async (req, res) => 
{
    const selectedTag = req.query.tagSearch || "";

    try 
    {
        let result;
        //checks if it has a tag to search for
        if (selectedTag) 
        {
            result = await db.query(
                "SELECT * FROM blogs WHERE sort_tag = $1 ORDER BY date_created DESC",
                [selectedTag]
            );
        } 
        else 
        {
            result = await db.query(
                "SELECT * FROM blogs ORDER BY date_created DESC"
            );
        }
        //Send in the posts
        res.render("index", 
        {
            posts: result.rows,
            selectedTag: selectedTag,
            currentUser: req.session.user
        });
        
    } catch (error) 
    {
        console.log(error); 
        res.status(500).send("Database error");
    }
});

/*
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
*/

app.post("/posts", async (req, res) => 
{
    if(!req.session.user)
    {
        return res.redirect("/signin");
    }

    try 
    {
        await db.query
        (
            `INSERT INTO blogs 
            (creator_name, creator_user_id, title, body, sort_tag, date_created)
            VALUES ($1, $2, $3, $4, $5, CURRENT_TIMESTAMP)`,
            [
                req.session.user.name,
                req.session.user.user_id,
                req.body.title,
                req.body.content,
                req.body.sortTag
            ]
        );

        res.redirect("/");
    } catch (error) {
        console.log(error);
        res.status(500).send("Database error");
    }
});

//Delete post functiton
/*
app.post("/posts/:id/delete", (req, res) => 
{
    //turns ID into a number it can work with instead of a string
    const postId = Number(req.params.id);
    posts = posts.filter((post) => post.id !== postId);
    //reload the page
    res.redirect("/");
});
*/
app.post("/posts/:id/delete", async (req, res) => {
    const postId = Number(req.params.id);

    if(!req.session.user)
    {
        return res.redirect("/signin");
    }

    try{
        await db.query
        (
            "DELETE FROM blogs WHERE blog_id = $1 AND creator_user_id = $2",
            [postId, req.session.user.user_id]
        );

        res.redirect("/");
    } catch (error) {
        console.log(error);
        res.status(500).send("Database error");
    }
});

//Open post editor
/*
app.get("/posts/:id/edit", (req, res) => 
{
    const postId = Number(req.params.id);

    const post = posts.find((post) => post.id === postId);

    res.render("edit", { post });
});
*/

app.get("/posts/:id/edit", async (req, res) =>
{
    //turns ID into a number it can work with instead of a string
    const postId = Number(req.params.id);
    
    //Makes sure user is signed in
    if (!req.session.user)
    {
        return res.redirect("/signin");
    }

    try
    {
        const result = await db.query
        (
            "SELECT * FROM blogs WHERE blog_id = $1 AND creator_user_id = $2",
            [postId, req.session.user.user_id]
        );

        if (result.rows.length === 0)
        {
            return res.status(403).send("You cannot edit this post.");
        }

        res.render("edit",
        {
            post: result.rows[0]
        });
    } catch (error)
    {
        console.log(error);
        res.status(500).send("Database error");
    }
});

//Save edited post
/*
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
*/

app.post("/posts/:id/edit", async (req, res) =>
{
    const postId = Number(req.params.id);

    if (!req.session.user)
    {
        return res.redirect("/signin");
    }

    try
    {
        await db.query
        (
            `UPDATE blogs
             SET title = $1, body = $2
             WHERE blog_id = $3 AND creator_user_id = $4`,
            [
                req.body.title,
                req.body.content,
                postId,
                req.session.user.user_id
            ]
        );

        res.redirect("/");
    } catch (error) {
        console.log(error);
        res.status(500).send("Database error");
    }
});

app.get("/signin", (req, res) => 
{
    res.render("signin", { error: null });
});

app.post("/signin", async (req, res) => 
{
    const userId = req.body.user_id;
    const password = req.body.password;

    try 
    {
        const result = await db.query
        (
            "SELECT * FROM users WHERE user_id = $1 AND password = $2",
            [userId, password]
        );

        if (result.rows.length === 0) 
        {
            return res.render("signin",
            {
                error: "Incorrect user ID or password."
            });
        }

        req.session.user = result.rows[0];

        res.redirect("/");
    } catch (error) {
        console.log(error);
        res.status(500).send("Database error");
    }
});

app.get("/signup", (req, res) => 
{
    res.render("signup", { error: null });
});


app.post("/signup", async (req, res) => 
{
    const userId = req.body.user_id;
    const password = req.body.password;
    const name = req.body.name;

    try
    {
        const existingUser = await db.query
        (
            "SELECT * FROM users WHERE user_id = $1",
            [userId]
        );

        if(existingUser.rows.length > 0) 
        {
            return res.render("signup", {
                error: "That user ID is already taken."
            });
        }

        await db.query
        (
            "INSERT INTO users (user_id, password, name) VALUES ($1, $2, $3)",
            [userId, password, name]
        );

        res.redirect("/signin");
    } catch (error) 
    {
        console.log(error);
        res.status(500).send("Database error");
    }
});

//End the session so the user is logged out
app.post("/logout", (req, res) =>
{
    req.session.destroy(() => 
    {
        res.redirect("/signin");
    });
});



// Start the server on port 3000
app.listen(port, () => 
{
    console.log(`Server running on port:${port}`);
});