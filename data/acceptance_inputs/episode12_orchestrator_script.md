# EPISODE 12 — UiPath Orchestrator and Robot Explained | Publish, Schedule and Monitor Automations

## Scene 1 — Introduction

Welcome back to UiPath Tutorials for Beginners by UiPath Community AJIET.

Throughout our previous episodes, we've learned how to build automation workflows using UiPath Studio.

We've explored variables, conditional logic, loops, Data Tables, Excel Automation, File and Folder Automation, PDF Automation, Email Automation, and Web Automation.

But here's an important question.

Once we've created an automation workflow, how do we run it outside UiPath Studio?

What if we want an automation to execute automatically at a specific time every day?

And how can an organization manage multiple automation processes and monitor whether they are running successfully?

This is where UiPath Orchestrator and Robots become important.

In this episode, we'll understand what Orchestrator does, explore the role of Robots, learn how to publish automation projects, create jobs, schedule executions, and monitor their results.

Let's get started!

## Scene 2 — What Is UiPath Orchestrator?

First, let's understand what UiPath Orchestrator actually is.

UiPath Orchestrator is a centralized platform used to deploy, manage, schedule, and monitor automation processes.

Think of it as a control center for managing automation across an organization.

When we build a workflow in UiPath Studio, we can publish it so that it can be deployed and executed through the Orchestrator environment.

Orchestrator helps us manage automation packages, processes, jobs, robots, queues, and assets.

Let's understand these terms.

A package contains the published automation project.

A process represents an automation configured for execution.

A job is an individual execution of that process.

A robot is the software component that executes the automation.

And assets allow us to centrally manage information such as configuration values and credentials, depending on the asset type.

These components work together to help organizations manage automation more efficiently.

## Scene 3 — Understanding UiPath Robots

Now let's explore UiPath Robots.

A UiPath Robot is responsible for executing automation workflows.

When we create a process in Studio and deploy it, a Robot can execute that automation according to the configured environment and permissions.

There are two commonly discussed execution models: Attended and Unattended.

An Attended Robot works alongside a human user.

For example, an employee might start an automation from their desktop to help complete a repetitive task.

An Unattended Robot can execute automations without requiring a person to manually start each run.

For example, an organization might schedule an unattended process to generate a daily report overnight.

The appropriate execution model depends on the business requirement, licensing, machine configuration, and deployment setup.

Remember, Orchestrator manages and coordinates automation execution, while Robots perform the actual automation work.

## Scene 4 — Publishing an Automation from UiPath Studio

Now let's see how we can publish an automation project.

Open UiPath Studio and create or open a sample project.

For this demonstration, let's use a simple automation that displays a message:

Hello from UiPath Orchestrator!

Before publishing, save the project and make sure it runs successfully in Studio.

Next, go to the Publish option in UiPath Studio.

Select the appropriate publishing destination configured for your environment.

For example, this may be an Orchestrator package feed or another supported publishing destination.

Configure the package information and publish the project.

Once publishing is complete, UiPath creates a package containing our automation.

This package can now be made available for deployment through the configured Orchestrator environment.

An important point to understand is that publishing and running are two different operations.

Publishing makes the automation package available.

Deployment and execution are managed through the appropriate Orchestrator configuration.

## Scene 5 — Exploring the Orchestrator Dashboard

Now let's open UiPath Orchestrator.

Sign in to the authorized Orchestrator environment.

The interface may vary depending on the Orchestrator version, licensing, and organization configuration.

Let's explore some of the important areas.

First, we have the Home or dashboard area, which provides an overview of automation activity and relevant information.

Next, we have Processes, where deployed automation processes can be managed.

Jobs allow us to view individual automation executions and their status.

Robots provide information about the configured execution resources.

Queues allow us to manage work items that need to be processed.

Assets help us manage shared configuration values and credentials.

These sections provide centralized visibility into automation operations.

For this demonstration, we'll focus on creating a process and executing it.

## Scene 6 — Creating a Process and Running a Job

Now that our package has been published, let's configure it for execution.

Navigate to the appropriate Processes section in Orchestrator.

Select the option to create or add a process.

Choose the published package and configure the required process details.

The exact configuration depends on your folder, runtime, and robot setup.

Once the process has been created, it becomes available for execution in the configured environment.

Now let's create a job.

Navigate to the Jobs section and select the option to start a job.

Choose the process we just configured.

Select the appropriate execution target if required.

Start the job.

Orchestrator requests the configured Robot to execute the automation.

Let's observe the execution status.

A job may show statuses such as Pending, Running, Successful, or Faulted, depending on its execution state.

In our demonstration, once the workflow finishes successfully, the job status should indicate Successful.

This allows us to monitor whether an automation has completed as expected.

## Scene 7 — Scheduling Automation Jobs

Now let's explore one of the most useful features of Orchestrator: scheduling.

Imagine that an organization generates a daily report every morning.

Instead of manually starting the automation each day, we can configure a schedule.

Navigate to the appropriate scheduling or trigger configuration in Orchestrator.

Create a new schedule or time trigger.

For example, let's configure the automation to run every day at 9 AM.

Select the appropriate process and configure the recurrence settings.

Save the configuration.

Now Orchestrator can initiate the job according to the configured schedule, provided that the required execution resources are available.

We can also configure recurring schedules based on the available options.

For example, a process might run every day, every week, or at another specified interval.

This is especially useful for automating daily reports, data synchronization, invoice processing, and other repetitive business operations.

## Scene 8 — Monitoring Jobs, Logs, Queues and Assets

Now let's understand how Orchestrator helps us monitor automation execution.

Navigate to the Jobs section.

Here, we can inspect individual job executions and their statuses.

If a job fails, we can investigate the available error details and logs.

Logs help us understand what happened during the execution of an automation.

For example, a log might indicate that a particular activity failed because a required file was missing.

Next, let's understand Queues.

Queues are used to manage collections of work items that need to be processed.

For example, an invoice-processing automation might use a queue containing multiple invoice transactions.

The automation can retrieve and process these items individually.

We also have Assets.

Assets allow us to store shared configuration information that automation processes can access.

For example, we might store an application URL, a configuration value, or a credential using the appropriate asset type.

Using Orchestrator for these operations makes automation management more centralized and easier to maintain.

## Scene 9 — Recap and Conclusion

Let's quickly recap what we've learned in this episode.

We started by understanding UiPath Orchestrator and its role in managing automation processes.

We explored UiPath Robots and learned the difference between Attended and Unattended execution.

We published an automation project from UiPath Studio.

We explored the Orchestrator interface and understood Processes, Jobs, Robots, Queues, and Assets.

We learned how to create a process and start an automation job.

We also explored scheduling and monitoring automation execution using logs and job statuses.

Now you understand how automation projects can move beyond the development environment and be managed through a centralized platform.

Throughout this beginner series, we've covered the foundations of building, executing, and managing automation workflows using UiPath.

From simple activities and variables to web automation, PDF processing, and Orchestrator, we've gradually explored how different components work together to automate real-world business tasks.

There is still much more to learn, including REFramework, advanced exception handling, database automation, APIs, and more advanced RPA concepts.

Thank you for watching UiPath Tutorials for Beginners by UiPath Community AJIET.

Keep learning, keep automating, and we'll see you in the next episode!
