service uasService {

    // Action to fetch monthly usage
    action fetchUsage(fromDate: String,
                      toDate: String) returns String;

    // Action to fetch monthly cost
    action fetchCost(fromDate: String,
                     toDate: String)  returns String;

    action fetchUsers()               returns String;
}

service metricService @(impl: './metrics-service.js') {

    action getSpacedetails()          returns String;

}
