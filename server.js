const express = require("express");
const http = require('http');
const path = require('path');
const cors = require("cors");
const bodyParser = require('body-parser');
const multer = require('multer');
const session = require('express-session');
const cookieParser = require('cookie-parser');
const flash = require('connect-flash');
const upload = multer();
const {v4: uuidv4} = require('uuid');
const process = require('process');
const morgan = require("morgan");

require('dotenv').config();
const app = express();
const {sequelize, user_groups, users, pages} = require("./app/Database/index")

const {testRouter, userRoutes, controllerRoutes, adminRoutes} = require('./app/routes');
const {ROLES, UPLOAD_DIRECTORY_MAPPING, UPLOAD_DIRECTORY} = require("./app/config/enum");
const FileHandler = require("./app/Libraries/FileHandler/FileHandler");
const {getUserDirectory, generateHash} = require("./app/Helper");
const Order = require("./app/Models/Order");
const ReferralController = require("./app/Controllers/Api/ReferralController");
const PaymentController = require("./app/Controllers/Api/PaymentController");
const Socket = require("./socket.js");
const apiAuthentication = require("./app/Middleware/ApiAuthentication");

app.use(morgan((tokens, req, res) => {
    console.log(
        "\x1b[31m" + tokens.method(req, res),
        "\x1b[32m" + tokens.url(req, res),
        "\x1b[33m" + tokens.status(req, res),
        "\x1b[34m" + tokens['response-time'](req, res) + 'ms' + "\n",
        "\x1b[31m" + "Token---->>>>" + JSON.stringify(req.headers.token) + "\n",
        "\x1b[32m" + "API Token---->>>>" + JSON.stringify(req.headers.authorization) + "\n",
        "\x1b[33m" + "Params---->>>>" + JSON.stringify(req.params) + "\n",
        "\x1b[34m" + "Query---->>>>" + JSON.stringify(req.query) + "\n",
        "\x1b[31m" + "Body---->>>>" + JSON.stringify(req.body) + "\n",
        "\x1b[0m"
    );
}));
if (process.env.APP_ENV == "production") {
    // disable console log
    console.log = function () {
    };
}
/**App Setup */
app.use(upload.any());
app.use(cors());
app.use(bodyParser.urlencoded({extended: true}))
app.use(bodyParser.json())
app.set("view engine", "ejs");
app.set("views", path.join(__dirname, "/templates"));
app.use('/', express.static('uploads'));
// app.use('/public', express.static('public'));
//app.use('/' + UPLOAD_DIRECTORY_MAPPING[UPLOAD_DIRECTORY.USER], express.static('upload/' + UPLOAD_DIRECTORY.USER));

// Set Cookie Parser, sessions and flash
app.use(cookieParser('NotSoSecret'));
app.use(session({
    secret: 'something',
    cookie: {maxAge: 60000},
    resave: true,
    saveUninitialized: true
}));
app.use(flash());
app.use(function (req, res, next) {
    res.locals.message = req.flash();
    next();
});
// Error handling middleware
app.use((err, req, res, next) => {
    if (err) {
        console.log("err:", err)
        res.status(500).send({
            code: 500,
            message: err.message,
            data: {},
        });
    } else {
        next();
    }
});
process.on('uncaughtException', (err) => {
    console.error('Uncaught Exception:', err);
    process.exit(1);
});

process.on('unhandledRejection', (reason, promise) => {
    console.error('Unhandled Rejection:', reason);
    process.exit(1);
});


/**All Route */

app.use('/test', testRouter)
app.use('/api/user', userRoutes)
app.use('/api/admin', adminRoutes)
app.use('/web', controllerRoutes)


app.get("/", (req, res) => res.render("welcome"))
app.get("/privacy-policy", async (req, res) => {
    const page = await pages.findOne({where: {slug: "privacy-policy"}, raw: true});
    if (!page) {
        return res.status(404).send({message: "Page Not Found"});
    }
    page.content = JSON.parse(page.content);
    return res.render("page-template", page);
})
app.get("/terms-and-conditions", async (req, res) => {
    const page = await pages.findOne({where: {slug: "terms-and-conditions"}, raw: true});
    if (!page) {
        return res.status(404).send({message: "Page Not Found"});
    }
    page.content = JSON.parse(page.content);
    return res.render("page-template", page);
})
/*app.get("/order-reminder", async (req, res) => {
    await Order.instance().orderPaymentReminder();
    res.render('welcome');
})*/
app.post("/webhook", (req, res) => (new ReferralController()).store({
    request: req,
    response: res
}))
app.post("/booked/webhook", (req, res) => (new ReferralController()).leadBookedTrigger({
    request: req,
    response: res
}))
app.post("/purchased/webhook", (req, res) => (new ReferralController()).leadPurchasedTrigger({
    request: req,
    response: res
}))
app.post("/payment/webhook", (req, res) => (new PaymentController()).webhook({
    request: req,
    response: res
}))

// Pharmetika Webhook - Log and process incoming order events
const fs = require('fs');
const pharmetikaLogFile = path.join(__dirname, 'logs', 'pharmetika-webhooks.log');
const PharmetikaController = require("./app/Controllers/Api/PharmetikaController");

// Ensure logs directory exists
if (!fs.existsSync(path.join(__dirname, 'logs'))) {
    fs.mkdirSync(path.join(__dirname, 'logs'), { recursive: true });
}

app.post("/webhook/pharmetika", (req, res) => {
    const timestamp = new Date().toISOString();

    // Build log entry for file
    let logEntry = "\n";
    logEntry += "═══════════════════════════════════════════════════════════════\n";
    logEntry += "   PHARMETIKA WEBHOOK - " + timestamp + "\n";
    logEntry += "═══════════════════════════════════════════════════════════════\n";
    logEntry += "\n📋 Body:\n";
    logEntry += JSON.stringify(req.body, null, 2) + "\n";

    if (req.body.event_data) {
        const data = req.body.event_data;
        logEntry += "\n🔑 Key Information:\n";
        logEntry += "   Event: " + (data.event || "N/A") + "\n";
        logEntry += "   Patient ID: " + (data.patient_id || "N/A") + "\n";
        logEntry += "   RX Number: " + (data.rx_number || "N/A") + "\n";
        logEntry += "   Status: " + (data.medication_order_status?.workflow_status || "N/A") + "\n";
        logEntry += "   Tracking ID: " + (data.tracking_id || "N/A") + "\n";
    }

    logEntry += "\n═══════════════════════════════════════════════════════════════\n";

    // Write to log file (non-blocking)
    fs.appendFile(pharmetikaLogFile, logEntry, (err) => {
        if (err) console.error("Error writing to Pharmetika log file:", err);
    });

    // Process webhook with controller (handles DB updates and response)
    (new PharmetikaController()).webhook({ request: req, response: res });
})

/**Server Starting */
const force = process.argv[2] === '--force'
const alter = process.argv[2] === '--alter';
const httpServer = http.createServer(app)
Socket.instance(httpServer)

httpServer.listen(process.env.BACKEND_PORT, () => {
    console.log("Server is running on PORT : ", process.env.BACKEND_PORT)
    sequelize.sync({force, alter}).then(async () => {
        console.log("Drop and re-sync db.");

        if (force) {
            await FileHandler.makeDirectory(getUserDirectory());

            const obj = [{
                id: 1,
                title: "Super Admin",
                type: ROLES.ADMIN,
                createdAt: new Date(),
                updatedAt: new Date()
            },
                {
                    id: 2,
                    title: "App User",
                    type: ROLES.USER,
                    createdAt: new Date(),
                    updatedAt: new Date()
                },
                {
                    id: 3,
                    title: "Provider",
                    type: ROLES.PROVIDER,
                    createdAt: new Date(),
                    updatedAt: new Date()
                }
            ]
            const record = await user_groups.bulkCreate(obj)
            console.log("User Groups Records Created ! ")


            const admin_data = {
                user_type: ROLES.ADMIN,
                name: "Admin",
                email: "refresh-admin@yopmail.com",
                password: generateHash("test@123"),
                device_type: "web",
                device_token: "123123123"
            }

            const admin_record = await users.create(admin_data)
            console.log("Admin Record Created ! ")


            const pages_data = [
                {
                    title: "Privacy Policy",
                    slug: "privacy-policy",
                    content: "Lorem epsum",
                    url: "https://trangotech.com/privacy-policy-terms-of-service/",
                    createdAt: new Date()
                },
                {
                    title: "Terms And Conditions",
                    slug: "terms-conditions",
                    content: "Lorem epsum",
                    url: "https://trangotech.com/privacy-policy-terms-of-service/",
                    createdAt: new Date()
                },
            ]


            await pages.bulkCreate(pages_data);
            console.log("Pages Records Created ! ")

        }

        require("./app/config/validator");
        require("./cron");
    });

})
