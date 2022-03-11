function PhoneValidation(fieldId) {
    $("#" + fieldId).keyup(function () {
        if ($("#Valid").text() != '') {
            $("#Valid").html("");
        }
        if ($("#" + fieldId).val().length != 11) {
            $("#Valid").html("Phone number must be 11 digits");
        }
        else {
            $("#Valid").html("");
        }
    });
}