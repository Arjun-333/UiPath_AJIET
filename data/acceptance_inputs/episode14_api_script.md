# EPISODE 14 — UiPath API Integration Explained | Connect, Get Data and Automate with APIs

## Scene 1 — Introduction

Welcome back to UiPath Tutorials for Beginners by UiPath Community AJIET.

In our previous episode, we explored REFramework in UiPath. We learned how to organize automation projects, process transactions, manage configuration, and handle exceptions using a structured framework.

But here's something interesting.

What if our automation needs information from an external application?

For example, imagine building an automation that retrieves weather information, checks product details, accesses customer records, or sends information to another application.

Do we need to open the website manually and copy everything?

Not necessarily.

We can use APIs to allow applications to communicate with each other.

In this episode, we'll understand what APIs are, explore HTTP methods, learn how to send requests using UiPath, and process the information returned by external services.

We'll also build a practical API Integration Automation.

Let's get started!

## Scene 2 — What Is an API?

First, let's understand what an API actually is.

API stands for Application Programming Interface.

In simple terms, an API allows two software applications to communicate and exchange information.

Let's take a real-world example.

Imagine that we have a weather application on our phone.

When we open the application, it needs information about the current weather.

Instead of collecting this information itself, the application can request it from an external weather service through an API.

The service processes the request and sends back a response containing the requested information.

The application then displays that information to the user.

The same concept can be used in UiPath.

Our automation can send a request to an external API, receive a response, process the returned information, and use it in another workflow.

This is especially useful when working with third-party applications, databases, cloud platforms, and external business services.

## Scene 3 — Understanding REST APIs and HTTP Methods

Now let's understand REST APIs.

REST stands for Representational State Transfer.

A REST API allows applications to communicate using standard HTTP requests.

When working with REST APIs, we commonly encounter four important HTTP methods.

The first is GET.

GET is used to retrieve information from a server.

For example, we can use GET to retrieve a list of users from an external service.

The second is POST.

POST is used to send data to a server, often to create a new resource.

For example, we might send customer information to an API.

The third is PUT.

PUT is commonly used to update or replace an existing resource.

And finally, we have DELETE.

DELETE is used to request the removal of a resource.

An important concept here is the API endpoint.

An endpoint is the URL through which we access a particular API resource.

For example, a service might provide an endpoint for retrieving users and another endpoint for retrieving individual user details.

When sending a request, we may also need headers, query parameters, or a request body.

These provide additional information required by the API.

## Scene 4 — Getting Started with API Requests in UiPath

Now let's implement our first API request in UiPath Studio.

Open UiPath Studio and create a new process.

Before starting, make sure the appropriate HTTP Request or WebAPI activities package is available in your project.

The exact activity name and configuration may depend on the package and version installed.

For this demonstration, we'll use a public testing API called JSONPlaceholder.

It provides sample data that developers can use to experiment with API requests.

Let's begin with a GET request.

Search for the HTTP Request activity in the Activities panel and add it to your workflow.

Configure the request URL as:

https://jsonplaceholder.typicode.com/users

Set the HTTP method to GET.

We don't need authentication for this public demonstration endpoint.

Now configure the activity to capture the response.

Depending on the installed activity, the response may be returned as a String or another supported response type.

Create a String variable called apiResponse and assign the response content to it.

Let's run the workflow.

UiPath sends a GET request to the API endpoint.

The server processes our request and returns a response containing sample user information.

To inspect the result, add a Message Box activity and display apiResponse.

Run the workflow again.

We should now see the response returned by the API.

Notice that the response contains structured information rather than a simple sentence.

This brings us to our next topic: JSON.

## Scene 5 — Understanding JSON Responses

When applications exchange structured information through APIs, they commonly use a format called JSON.

JSON stands for JavaScript Object Notation.

It is a lightweight format used to represent structured data.

Let's look at a simplified example.

Imagine an API returns the following information:

An ID of 101.

A name of Alex.

An email address.

And a status of Active.

In JSON, this information can be represented using key-value pairs.

For example, the key name identifies the property, and the value Alex represents its data.

JSON can also contain arrays, which allow multiple objects to be returned in a single response.

For example, our GET request to JSONPlaceholder returned a list of user objects.

Now, displaying the entire JSON response is not always useful.

We usually want to extract particular values from it.

For this, we can deserialize the JSON response.

UiPath provides JSON-related functionality through the activities and libraries available in the project.

Depending on the installed package, we can use Deserialize JSON or equivalent JSON parsing functionality.

Let's create a workflow that parses the API response.

Provide apiResponse as the input.

Store the deserialized result in the appropriate JSON object variable.

Now we can access individual properties rather than treating the entire response as plain text.

For example, we can retrieve a user's name or email address.

This makes API responses much easier to process inside automation workflows.

## Scene 6 — Sending Data Using a POST Request

So far, we've learned how to retrieve information using GET.

But what if we want to send information to an external service?

For this, we'll use POST.

Let's continue with JSONPlaceholder.

It provides a testing endpoint that accepts sample POST requests.

In UiPath Studio, add another HTTP Request activity.

Set the request URL to:

https://jsonplaceholder.typicode.com/posts

Change the HTTP method to POST.

Now we need to provide a request body.

For this demonstration, we'll send a JSON object containing:

A title.

A body.

And a user ID.

For example, the title can be UiPath API Tutorial.

The body can be Learning API Integration.

And the user ID can be 1.

Configure the request body using the format required by the installed activity.

Also configure the Content-Type header as application/json where required.

Now execute the workflow.

UiPath sends the POST request to the testing API.

The service returns a response containing the submitted information and a generated identifier.

This demonstrates how we can send structured data to an external service using UiPath.

One important point to remember is that JSONPlaceholder is a testing service.

It simulates certain write operations, but the POST response does not mean that the submitted record has been permanently stored.

In real applications, the behavior depends on the API implementation.

## Scene 7 — Building a Practical API Integration Automation

Now let's combine what we've learned and build a practical API Integration Automation.

Our objective is to retrieve user information from an external API and save selected details into an Excel spreadsheet.

First, open UiPath Studio and create a new process.

Add an HTTP Request activity.

Configure the endpoint as:

https://jsonplaceholder.typicode.com/users

Set the method to GET.

Capture the response in a String variable called apiResponse.

Next, deserialize the JSON response using the appropriate JSON activity or library.

Store the result in a JSON object variable.

Now we'll extract the required information.

For this demonstration, we need the user's ID, name, email address, and company name.

The response contains an array of user objects.

We can iterate through the returned objects using the appropriate collection-processing method.

For each user, retrieve the required properties.

Next, create a Data Table with the following columns:

UserID.

Name.

Email.

Company.

Add one row for every user returned by the API.

Once the Data Table is populated, open an Excel workbook using the Use Excel File activity.

Add a Write Range activity.

Provide the Data Table as the input and select the destination worksheet.

Let's run the workflow.

UiPath sends the GET request.

It receives the JSON response.

The automation processes each user object and extracts the required information.

Finally, it writes the results into Excel.

When we open the spreadsheet, we can see the user information organized into rows and columns.

And just like that, we've built an API-based data extraction automation.

This example combines several concepts we've learned throughout the series:

HTTP Requests.

JSON Processing.

Variables.

Loops.

Data Tables.

And Excel Automation.

## Scene 8 — API Status Codes, Error Handling and Best Practices

Before we finish, let's understand a few important concepts when working with APIs.

First, HTTP status codes.

These codes tell us the result of an API request.

A status code in the 200 range generally indicates success.

For example, 200 means OK, while 201 commonly indicates that a resource was created.

A 400-level status indicates a client-side problem.

For example, 401 means Unauthorized, and 404 means Not Found.

A 500-level status indicates a server-side problem.

For example, 500 means Internal Server Error.

Understanding these codes helps us determine whether an API request succeeded or failed.

Next, let's talk about authentication.

Some APIs are public and do not require authentication.

Others require an API key, OAuth token, or another authentication mechanism.

These credentials should be stored securely rather than hardcoded into workflows.

We should also handle timeouts, connection failures, rate limits, and invalid responses.

Finally, always validate the data returned by an API before using it in business operations.

A successful HTTP request does not automatically mean that the returned information is correct or complete.

## Scene 9 — Recap and Conclusion

Let's quickly recap what we've learned in this episode.

We started by understanding APIs and how they allow different applications to communicate.

We explored REST APIs and learned about GET, POST, PUT, and DELETE methods.

We created a GET request using UiPath and retrieved information from JSONPlaceholder.

We understood JSON responses and learned how to deserialize structured data.

We also created a POST request and sent information to an external service.

Finally, we combined API requests, JSON processing, Data Tables, and Excel activities to build a practical API Integration Automation.

Now you know how UiPath can communicate with external services and use API responses as part of a larger automation workflow.

This is an important step toward building more connected and powerful automation solutions.

Thank you for watching UiPath Tutorials for Beginners by UiPath Community AJIET.

Keep learning, keep automating, and we'll see you in the next tutorial!
