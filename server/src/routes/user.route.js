import Router from "express";
import upload from "../middleware/multer.middleware.js";
import { registerUser } from "../controllers/user.controller.js";


const route = Router();

route.route("/register").post(upload.none(), registerUser)


export default route;