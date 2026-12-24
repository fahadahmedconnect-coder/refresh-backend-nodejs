const _ = require("lodash")
const {validateAsync} = require("../../Helper/index.js");
const RestController = require("../RestController");

class ProviderController extends RestController {

    constructor(model = 'Provider') {
        super(model)
        this.resource = 'Provider';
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
                    firstname: 'required|min:2|max:100',
                    lastname: 'required|min:2|max:100',
                    username: "min:2|max:45",
                    email: 'required|email|unique:users,email|max:250',
                    password: 'required|min:8|max:30',
                    license_number: 'required',
                    dea_number: 'required',
                    npi_number: 'required',
                    location_id: 'required',
                    mobile_no: 'required',
                    credential: 'required|in:MD,DO,NP,PA'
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


module.exports = ProviderController;