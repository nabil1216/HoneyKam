"use strict";

var connection = new signalR.HubConnectionBuilder().withUrl("/chatHub").build();


connection.on("ReceiveMessage", function (userId, userName, message) {
    var PColors = ["#2EFFAB", "#FF2EE3", " #2c0b85", " #bb7b1c", "#26e430", " #26e4da", " #801e46", "#dd0e61"]
    var uurl = window.location.origin + "/img/ProfileImage/" + userId + ".jpg?";

    $("#newmessage").append(
        "<li>" +
        "<img style='height:30px;width: 30px;object-fit: contain;' onclick='GotoProfile2(\"" + userId + "\")' src=" + uurl + " " +
        " alt=''>" +
        "<p style='margin:0;padding:0;font-size:12px' >" +
        "<span class='badge' style='font-size:13px;color: " + PColors[userId] + "'>" + userName + "</span>" +
        message
        + "</p>" +
        "</li>"
    ).fadeIn('slow');

    chatBoxResize();
});

connection.start().then(function () {

}).catch(function (err) {
    return console.error(err.toString());
});

var sendMessageButton = document.getElementById("sendmessagetoserver");
if (sendMessageButton) {
    document.getElementById("sendmessagetoserver").addEventListener("click", function (event) {
        var userId = document.getElementById("userId").value;
        var message = document.getElementById("messageInput").value;
        if (message != '') {
            connection.invoke("SendMessage", userId, message).catch(function (err) {
                return console.error(err.toString());
            });
            document.getElementById("messageInput").value = '';
        }
        event.preventDefault();
    });
}


