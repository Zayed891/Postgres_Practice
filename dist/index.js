import { Client } from "pg";
import express from "express";
const app = express();
const pgClient = new Client("postgresql://neondb_owner:npg_npuTZ8DRF3Pl@ep-solitary-shadow-a46s1cd7-pooler.us-east-1.aws.neon.tech/neondb?sslmode=require&channel_binding=require");
app.use(express.json());
await pgClient.connect();
// const pgClient = new Client ({
//     user: "neondb_owner",
//     database: "neondb",
//     port: 5432,
//     host: "p-solitary-shadow-a46s1cd7-pooler.us-east-1.aws.neon.tech",
//     password: "npg_npuTZ8DRF3Pl",
//     ssl: true,
// }) 
// async function main(){
//     await pgClient.connect();
//     const response = await pgClient.query("SELECT * FROM users");
//     console.log( response.rows);
// }
// main();
async function createUsersTable() {
    const createTableQuery = `
    CREATE TABLE IF NOT EXISTS users(
        id SERIAL PRIMARY KEY,
        username VARCHAR(255) NOT NULL UNIQUE,
        email VARCHAR(255) NOT NULL UNIQUE,
        password VARCHAR(255) NOT NULL,
        created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
    );
  `;
    await pgClient.query(createTableQuery);
    console.log("Users table created");
}
async function createAddressesTable() {
    const createAddressesTableQuery = `
    CREATE TABLE IF NOT EXISTS addresses(
       id SERIAL PRIMARY KEY,
       user_id INTEGER NOT NULL,
       city VARCHAR(255) NOT NULL,
       country VARCHAR(255) NOT NULL,
       street VARCHAR(255) NOT NULL,
       pincode VARCHAR(20),
       created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
       FOREIGN KEY(user_id) REFERENCES users(id) on DELETE CASCADE
    )
    `;
    await pgClient.query(createAddressesTableQuery);
    console.log("addresses table created");
}
await createUsersTable();
await createAddressesTable();
app.post("/api/v1/signup", async (req, res) => {
    const username = req.body.username;
    const email = req.body.email;
    const password = req.body.password;
    const city = req.body.city;
    const country = req.body.country;
    const street = req.body.street;
    const pincode = req.body.pincode;
    try {
        const insertQuery = `INSERT INTO users (username,email,password) VALUES($1, $2, $3) RETURNING ID`;
        const addressesInsertQuery = `INSERT INTO addresses(city,country,street,pincode,user_id) VALUES($1, $2, $3, $4, $5);`;
        await pgClient.query("BEGIN;");
        const response = await pgClient.query(insertQuery, [username, email, password]);
        const userId = response.rows[0].id;
        const responseAddr = await pgClient.query(addressesInsertQuery, [city, country, street, pincode, userId]);
        await pgClient.query("COMMIT;");
        res.status(200).json({
            message: "You have signed up"
        });
    }
    catch (e) {
        res.status(500).json({
            message: "Internal Error",
            e
        });
    }
});
app.get("/metadata", async (req, res) => {
    const id = req.query.id;
    const userQuery = `SELECT id,username,email FROM users WHERE id=$1;`;
    const response = await pgClient.query(userQuery, [id]);
    const userResponse = response.rows[0];
    // console.log(response.rows[0]);
    const addressesQuery = `SELECT city,country,street,pincode FROM addresses WHERE user_id=$1;`;
    const response2 = await pgClient.query(addressesQuery, [id]);
    const addressResponse = response2.rows;
    res.status(200).json({
        userResponse,
        addressResponse
    });
});
app.get("/better_metadata", async (req, res) => {
    const id = req.query.id;
    const inputQuery = `SELECT users.id,users.username,users.email,addresses.city,addresses.country,addresses.street,addresses.pincode
      FROM users JOIN addresses ON users.id=addresses.user_id WHERE users.id=$1;
    `;
    const response = await pgClient.query(inputQuery, [id]);
    const finalResponse = response.rows;
    res.status(200).json({
        finalResponse
    });
});
app.listen(3000);
//# sourceMappingURL=index.js.map