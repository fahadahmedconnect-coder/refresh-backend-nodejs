const _ = require("lodash")
const {validateAsync} = require("../../Helper/index.js");
const RestController = require("../RestController");

class StaffController extends RestController {

    constructor(model = 'Staff') {
        super(model)
        this.resource = 'Staff';
        this.request; //adonis request obj
        this.response; //adonis response obj
        this.params = {}; // this is used for get parameters from url
    }


    async validation(action, id = 0) {
        let validator = [];
        let rules;

        switch (action) {
            case "store":
                rules = {
                    firstname: 'required|min:2|max:200',
                    lastname: 'required|min:2|max:200',
                    username: "min:2|max:45",
                    email: 'required|email|unique:users,email|max:250',
                    password: 'required|min:8|max:30',
                    location_id: 'required'
                }
                validator = await validateAsync(this.request.body, rules)
                break;
            case "update":
                rules = {}
                break;
        }
        return validator;
    }


}


module.exports = StaffController;