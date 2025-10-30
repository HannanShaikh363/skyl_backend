
const errorName = {
  UNAUTHORIZED: "UNAUTHORIZED",
  INVALIDCREDENTIALS: "INVALIDCREDENTIALS",
  FILE_REQUIRED: "FILE_REQUIRED",
  INVALIDMINIMUMQTY: "INVALIDMINIMUMQTY",
  PASSWORDTOOSHORT: "PASSWORDTOOSHORT",
  INVALIDFACTORYUSER:"INVALIDFACTORYUSER",
  BADREQUEST: "BADREQUEST",
  INTERNALSERVER: "INTERNALSERVER",
  FILEMISSING: "FILEMISSING",
  FACTORYMISMATCH: "FACTORYMISMATCH",
  COLLECTIONMISMATCH: "COLLECTIONMISMATCH",
  DESIGNFILEMISSING: "DESIGNFILEMISSING",
  SIZECHARTMISSING: "SIZECHARTMISSING",
  COLLECTIONNOTFOUND: "COLLECTIONNOTFOUND",
  DUPLICATEDETAIL: "DUPLICATEDETAIL",
  INVALIDPRINTINGMETHOD: "INVALIDPRINTINGMETHOD",
  DETAILALREADYEXIST: "DETAILALREADYEXIST",
  INVALIDPRODUCTID: "INVALIDPRODUCTID",
  INACTIVEPRODUCT: "INACTIVEPRODUCT",
  INVALIDPRODUCTDETAILID: "INVALIDPRODUCTDETAILID",
  INVALIDFACTORY: "INVALIDFACTORY",
  INVALIDFABRIC: "INVALIDFABRIC",
  INVALIDGENDER: "INVALIDGENDER",
  INVALIDEMAIL: "INVALIDEMAIL",
  INVALIDUSER: "INVALIDUSER",
  EMAILISREQUIRED: "EMAILISREQUIRED",
  INVALIDPASSWORD: "INVALIDPASSWORD",
  INVALIDPHONE: "INVALIDPHONE",
  INVALIDNAME: "INVALIDNAME",
  INVALIDCOUNTRY: "INVALIDCOUNTRY",
  INVALIDCOLOR: "INVALIDCOLOR",
  INVALIDSIZE: "INVALIDSIZE",
  INVALIDWEIGHT: "INVALIDWEIGHT",
  USERNOTFOUND: "USERNOTFOUND",
  CHATSNOTFOUND: "CHATSNOTFOUND",
  ORDERNOTFOUND: "ORDERNOTFOUND",
  INVALIDDETAILS: "INVALIDDETAILS",
  INVALIDPRICE: "INVALIDPRICE",
  INVALIDROLE: "INVALIDROLE",
  USERINACTIVE: "USERINACTIVE",
  NOTENOUGHAMOUNT: "NOTENOUGHAMOUNT",
  INVALIDOTP: "INVALIDOTP",
  OTPEXPIREDINVALID: "OTPEXPIREDINVALID",
  ALLFIELDSREQUIRED: "ALLFIELDSREQUIRED",
  PASSWORDDONTMATCH: "PASSWORDDONTMATCH",
  OTPNOTVERIFIED: "OTPNOTVERIFIED",
  INVALIDCOLLECTION: "INVALIDCOLLECTION",
  INVALIDCATEGORY: "INVALIDCATEGORY",
  INVALIDCURRENTPASSWORD: "INVALIDCURRENTPASSWORD",
  TOKENREQUIRED: "TOKENREQUIRED",
  INVALIDTOKEN: "INVALIDTOKEN",
  PASSWORDNOTSAME: "PASSWORDNOTSAME",
  ALREADYREGISTERED: "ALREADYREGISTERED",
  ALREADYCANCELLED: "ALREADYCANCELLED",
  OTPALREADYVERIFIED: "OTPALREADYVERIFIED",
  ALREADYUSEDPASSWORD: "ALREADYUSEDPASSWORD",
  SINGLEIMAGEONLY: "SINGLEIMAGEONLY",
  SAMENAME: "SAMENAME",
  REWARDEXIST: "REWARDEXIST",
  NOTFOUND: "NOTFOUND",
  FACTORYNOTFOUND: "FACTORYNOTFOUND",
  INVALIDINPUT: "INVALIDINPUT",
  NOMETHODFOUND: "NOMETHODFOUND",
  INVALIDCONFIGURATION: "INVALIDCONFIGURATION",
  INVALIDREFERRALCODE: "INVALIDREFERRALCODE",
  ALREADYEXIST: "ALREADYEXIST",
  INVALIDHEXCODE: "INVALIDHEXCODE",
  RECORDALREADYEXIST: "RECORDALREADYEXIST",
  FACTORYALREADYEXIST: "FACTORYALREADYEXIST",
  CATEGORYALREADYEXIST: "CATEGORYALREADYEXIST",
  SKUALREADYEXIST: "SKUALREADYEXIST",
  INVALIDTYPES: "INVALIDTYPES",
  INVALIDSTATUS: "INVALIDSTATUS",
  OPTIONSREQUIRED: "OPTIONSREQUIRED",
  OPTIONSNOTALLOWED: "OPTIONSNOTALLOWED",
  NOTALLOWEDTOUPDATE: "NOTALLOWEDTOUPDATE",
  BRANDTYPEALREADYEXIST: "BRANDTYPEALREADYEXIST",
  TASKTYPEALREADYEXIST: "TASKTYPEALREADYEXIST",
  IDNOTFOUND: "IDNOTFOUND",
  ACCESSKEYREQUIRED: "ACCESSKEYREQUIRED",
  INVALIDACESSTOKEN: "INVALIDACESSTOKEN",
  ALREADYREGISTERED: "ALREADYREGISTERED",
  ACCOUNTINACTIVE: "ACCOUNTINACTIVE",
  KEYISREQUIRED: "KEYISREQUIRED",
  INVALIDFILETYPE: "INVALIDFILETYPE",
  FILETOOLARGE: "FILETOOLARGE",
  BRANDTYPENOTFOUND: "BRANDTYPENOTFOUND",
  TASKTYPENOTFOUND: "TASKTYPENOTFOUND",
  QUOTATIONNOTACCEPTED: "QUOTATIONNOTACCEPTED",
  QUOTATIONISREJECTED: "QUOTATIONISREJECTED",
  BRANDTYPEINACTIVE: "BRANDTYPEINACTIVE",
  TASKTYPEINACTIVE: "TASKTYPEINACTIVE",
  BRANDALREADYCREATED: "BRANDALREADYCREATED",
  QUESTIONALREADYEXIST: "QUESTIONALREADYEXIST",
  COLLECTIONALREADYEXIST: "COLLECTIONALREADYEXIST",
  INVALIDQUESTIONID: "INVALIDQUESTIONID",
  REQUIREDQUESTIONMISSING: "REQUIREDQUESTIONMISSING",
  STOCKNOTAVAILABLE: "STOCKNOTAVAILABLE",
  INVALIDDATE: "INVALIDDATE",
  QTYNOTMATCHED: "QTYNOTMATCHED",
  CANNOTCANCEL: "CANNOTCANCEL",
  CANNOTREQUEST: "CANNOTREQUEST",
  CANNOTUPLOAD: "CANNOTUPLOAD",
  INAVLIDPRICE: "INAVLIDPRICE",
  ORDERNOTBELONGS: "ORDERNOTBELONGS",
  CANNOTGIVEFEEDBACK: "CANNOTGIVEFEEDBACK",
  SUPERADMINALREADYEXIST: "SUPERADMINALREADYEXIST"

};
const errorType = {
  FILEMISSING: {
    message: "File is missing",
    statusCode: 400,
  },
  FACTORYMISMATCH: {
    message: "Provided Product not belongs to given factory",
    statusCode: 400,
  },
  CANNOTCANCEL: {
    message: "Order cannot be cancelled because it is already in production or completed.",
    statusCode: 400
  },
  CANNOTREQUEST: {
    message: "Your request cannot be proceed",
    statusCode: 400
  },
  CANNOTUPLOAD: {
    message: "Unable to upload video",
    statusCode: 400
  },
  ORDERNOTBELONGS: {
    message: "Order not belongs to logged in user",
    statusCode: 400
  },
  QUOTATIONNOTACCEPTED: {
    message: "Quotation not accepted yet, payment not allowed.",
    statusCode: 400
  },
  QUOTATIONISREJECTED: {
    message: "Quotation is rejected.",
    statusCode: 400
  },
  CANNOTGIVEFEEDBACK: {
    message: "Cannot give feedback order not completed yet",
    statusCode: 400
  },
  COLLECTIONMISMATCH: {
    message: "Provided Product not belongs to given collection",
    statusCode: 400,
  },
  SIZECHARTMISSING: {
    message: "Size chart file is missing",
    statusCode: 400,
  },
  DESIGNFILEMISSING: {
    message: "Design File is missing",
    statusCode: 400,
  },
  INVALIDQUESTIONID: {
    message: "Invalid Question IDs",
    statusCode: 401,
  },
  INVALIDHEXCODE: {
    message: "Invalid Hex Code",
    statusCode: 401
  },
  INVALIDMINIMUMQTY: {
    message: "Inavlid Minimum Qty",
    statusCode: 401
  },
  INVALIDDATE: {
    message: "Invalid valid until date",
    statusCode: 401
  },
  QTYNOTMATCHED: {
    message: "Sum of item quantities must match total_qty",
    statusCode: 401
  },
  INVALIDTYPES: {
    message: "Invalid Type",
    statusCode: 400
  },
  INVALIDSTATUS: {
    message: "Invalid status",
    statusCode: 400
  },
  OPTIONSREQUIRED: {
    message: "Options are required for select, checkbox, radio",
    statusCode: 400,
  },
  INVALIDFACTORYUSER:{
    message:"Invalid Factory User or user not belongs to this factory",
    statusCode:400
  },
  FILE_REQUIRED: {
    message: "Video file is required",
    statusCode: 400,
  },
  OPTIONSNOTALLOWED: {
    message: "Options not allowed for text, textarea",
    statusCode: 400,
  },
  NOTALLOWEDTOUPDATE: {
    message: "You are not allowed to update factory details",
    statusCode: 400
  },
  FILETOOLARGE: {
    message: "File size must not exceed 2MB",
    statusCode: 400,
  },
  INVALIDFILETYPE: {
    message: "Profile picture must be in JPG, JPEG, PNG, or WEBP format.",
    statusCode: 400,
  },
  BADREQUEST: {
    message: "Some required fields are missing",
    statusCode: 400,
  },
  INVALIDEMAIL: {
    message: "Invalid Email Address",
    statusCode: 400,
  },
  INVALIDUSER: {
    message: "Invalid user",
    statusCode: 400
  },
  EMAILISREQUIRED: {
    message: "Email is required",
    statusCode: 400
  },
  SAMENAME: {
    message: "Name already exist",
    statusCode: 409,
  },
  INVALIDNAME: {
    message: "Invalid name format.",
    statusCode: 400,
  },
  INVALIDCOUNTRY: {
    message: "Invalid Country Code",
    statusCode: 400
  },
  INVALIDCOLOR: {
    message: "Invalid Color",
    statusCode: 400
  },
  INVALIDPRODUCTID: {
    message: "Invalid Product",
    statusCode: 400
  },
  INACTIVEPRODUCT: {
    message: "Product Inactive",
    statusCode: 400
  },
  INVALIDPRODUCTDETAILID: {
    message: "Invalid Product Detail Id",
    statusCode: 400
  },
  STOCKNOTAVAILABLE: {
    message: "Stock not available",
    statusCode: 400
  },
  INVALIDSIZE: {
    message: "Invalid Size",
    statusCode: 400
  },
  INVALIDWEIGHT: {
    message: "Invalid Weight",
    statusCode: 400
  },
  INVALIDPASSWORD: {
    message: "Invalid Password.",
    statusCode: 401,
  },
  INVALIDPHONE: {
    message: "Invalid Phone number",
    statusCode: 400,
  },
  INVALIDROLE: {
    message: "Invalid Role",
    statusCode: 401,
  },
  INTERNALSERVER: {
    message: "Internal server error",
    statusCode: 500,
  },
  USERINACTIVE: {
    message: "Account inactive. Contact support.",
    statusCode: 403,
  },
  OTPEXPIREDINVALID: {
    message: "OTP expired or invalid",
    statusCode: 401,
  },
  INVALIDOTP: {
    message: "Invalid OTP",
    statusCode: 400,
  },
  NOTENOUGHAMOUNT: {
    message: "Not enough amount in wallet",
    statusCode: 400
  },
  ALLFIELDSREQUIRED: {
    message: "All fields are required",
    statusCode: 400,
  },
  PASSWORDDONTMATCH: {
    message: "Passwords do not match",
    statusCode: 401,
  },
  PASSWORDTOOSHORT: {
    message: "Password must be at least 8 characters and include uppercase, lowercase, number, and special character.",
    statusCode: 400,
  },
  OTPNOTVERIFIED: {
    message: "OTP not verified. Please verify OTP before resetting password.",
    statusCode: 403,
  },
  INVALIDCURRENTPASSWORD: {
    message: "Invalid current password",
    statusCode: 401,
  },
  INVALIDCOLLECTION: {
    message: "Invalid collections",
    statusCode: 400
  },
  INVALIDCATEGORY: {
    message: "Invalid category",
    statusCode: 400
  },
  PASSWORDNOTSAME: {
    message: "New password must be different from the current password",
    statusCode: 401,
  },
  INVALIDCREDENTIALS: {
    message: "Invalid credentials",
    statusCode: 401,
  },
  TOKENREQUIRED: {
    message: "Token is required",
    statusCode: 401,
  },
  INVALIDTOKEN: {
    message: "Invalid or Expired Token",
    statusCode: 401,
  },
  UNAUTHORIZED: {
    message: "Authentication is needed to get requested response",
    statusCode: 401,
  },
  ALREADYREGISTERED: {
    message: "Already registered with this phone number or email",
    statusCode: 409,
  },
  ALREADYCANCELLED: {
    message: "Order already cancelled",
    statusCode: 409
  },
  USERNOTFOUND: {
    message: "User not found",
    statusCode: 404,
  },
  CHATSNOTFOUND: {
    message: "Chats not found",
    statusCode: 404,
  },
  ORDERNOTFOUND: {
    message: "Order not found",
    statusCode: 404
  },
  INVALIDDETAILS: {
    message: "Invalid Details",
    statusCode: 400,
  },
  REQUIREDQUESTIONMISSING: {
    message: "Please answer all required questions before submitting",
    statusCode: 400
  },
  OTPALREADYVERIFIED: {
    message: "Please generate OTP again",
    statusCode: 400,
  },
  ALREADYUSEDPASSWORD: {
    message: "This password has already been used.",
    statusCode: 409,
  },
  SINGLEIMAGEONLY: {
    message: "Only one image is allowed",
    statusCode: 400,
  },
  INVALIDPRICE: {
    message: "Invalid price",
    statusCode: 400,
  },
  INVALIDPRINTINGMETHOD: {
    message: "Invalid printing method",
    statusCode: 400,
  },
  NOTFOUND: {
    message: "Record not found",
    statusCode: 404,
  },
  FACTORYNOTFOUND: {
    message: "Factory not found",
    statusCode: 404
  },
  INVALIDINPUT: {
    message: "Inavlid Input",
    statusCode: 400,
  },
  INAVLIDPRICE: {
    message: "Invalid total price or final price",
    statusCode: 400,
  },
  INVALIDCONFIGURATION: {
    message: "Inavlid Configuration",
    statusCode: 400,
  },
  ALREADYEXIST: {
    message: "Profile already exists",
    statusCode: 409,
  },
  SUPERADMINALREADYEXIST: {
    message: "This factory super admin already exists",
    statusCode: 409,
  },
  SKUALREADYEXIST: {
    message: "SKU already exists",
    statusCode: 409
  },
  CATEGORYALREADYEXIST: {
    message: "Category already exists",
    statusCode: 409,
  },
  RECORDALREADYEXIST: {
    message: "Record already exists",
    statusCode: 409,
  },
  FACTORYALREADYEXIST: {
    message: "Factory already exists",
    statusCode: 409,
  },
  COLLECTIONALREADYEXIST: {
    message: "Collection already exists",
    statusCode: 409
  },
  DUPLICATEDETAIL: {
    message: "Duplicate detail in Request",
    statusCode: 409
  },
  DETAILALREADYEXIST: {
    message: "Detail already exist with this product",
    statusCode: 409
  },
  COLLECTIONNOTFOUND: {
    message: "Collection not found",
    statusCode: 400
  },
  INVALIDFACTORY: {
    message: "Factory not found",
    statusCode: 400
  },
  INVALIDFABRIC: {
    message: "Fabric not found",
    statusCode: 400
  },
  INVALIDGENDER: {
    message: "Gender not found",
    statusCode: 400
  },
  QUESTIONALREADYEXIST: {
    message: "Question already exists",
    statusCode: 409,
  },
  BRANDTYPEALREADYEXIST: {
    message: "Brand Type already exists",
    statusCode: 409,
  },
  TASKTYPEALREADYEXIST: {
    message: "Task Type already exists",
    statusCode: 409,
  },
  BRANDTYPENOTFOUND: {
    message: "Brand Type not found",
    statusCode: 400,
  },
  TASKTYPENOTFOUND: {
    message: "Task Type not found",
    statusCode: 400
  },
  BRANDTYPEINACTIVE: {
    message: "Brand Type is InActive",
    statusCode: 403
  },
  TASKTYPEINACTIVE: {
    message: "Task Type is InActive",
    statusCode: 403
  },
  BRANDALREADYCREATED: {
    message: "Brand Profile already created",
    statusCode: 409,
  },
  IDNOTFOUND: {
    message: "ID not found",
    statusCode: 404,
  },
  ACCESSKEYREQUIRED: {
    message: "Access key required",
    statusCode: 400
  },
  INVALIDACESSTOKEN: {
    message: "Invalid access token",
    statusCode: 400
  },
  ALREADYREGISTERED: {
    message: "Email already registered with a different role",
    statusCode: 409
  },

};

const successName = {
  CREATED: "Created successfully",
  UPDATED: "Updated Successfully",
  DELETED: "Deleted successfully",
  SUCCESS: "Success",
  CHATASSIGNED:"Chat assigned successfully",
  SUBMITTED: "Submitted successfully",
  REGISTER: "User registered successfully",
  BRANDTYPECREATED: "Brand type created successfully",
  TASKTYPECREATED: "Task type created succesfully",
  BRANDTYPEUPDATED: "Brand type updated successfully",
  SURVEYQUESTIONUPDATED: "Survey question updated",
  TASKTYPEUPDATED: "Task type updated successfully",
  COLLECTIONUPDATED: "Collection updated successfully",
  LOGIN: "Logged in successfully",
  CHATSFETCHED: "Chat fetched successfully",
  UPDATEUSER: "User updated successfully",
  PASSWORDCHNAGED: "Password changed successfully",
  OTPSEND: "OTP sent to your Phone Number",
  OTPVERIFIED: "OTP verified successfully",
  RESETPASSWORD: "Password reset successfully",
  TOKENREFRESH: "Tokens refreshed successfully",
  USERFETCHED: "User fetched successfully",
  GUESTLOGIN: "Guest login successfully",
  LOGOUT: "Logout Successfully",
  REQUESTED: "Production video requested",
  CONFIGURATIONSUPDATED: "Configuration updated successfully",
  CONFIGURATIONSADDED: "Configuration addedd successfully",
  USERDELETED: "User deleted successfully",
  GETCONFIGURATIONS: "Configuration get successfully",
  QUOTATIONSUCCESS: "Quotation created successfully waiting for customers approval",
  ADMINROLEID: 1,
  MANUFACTURERID: 3,
  CUSTOMERID: 4
};

module.exports = { errorName, successName, errorType };