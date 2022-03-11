$(document).ready(function () {
    
    if (msg == 'Saved') {
        swal({
            title: 'Saved',
            text: '' + msgEntry+ 'Successfully Saved',
            type: 'success'
        });
        setTimeout(function () {
            swal.close();
        },
            5000);
    }

    if (msg == 'Updated') {
        swal({
            title: 'Updated',
            text: '' + msgEntry + 'Data Successfully Updated',
            type: 'success'
        });
        setTimeout(function () {
            swal.close();
        },
            5000);
    }


    if (msg == 'Deleted') {
        swal({
            title: 'Deleted',
            text: '' + msgEntry + 'Successfully Deleted',
            type: 'success'
        });
        setTimeout(function () {
            swal.close();
        },
            5000);
    }



    if (msg == 'NotDeleted') {
        swal({
            title: 'Error',
            text: 'There is an error! Please try again',
            type: 'error'
        });
        setTimeout(function () {
            swal.close();
        },
            5000);
    }




    if (msg == 'Existed') {
        swal({
            title: 'Warnning',
            text: '' + msgEntry + 'Already Existed',
            type: 'warning'
        });
        setTimeout(function () {
            swal.close();
        },
            5000);
    }


    if (msg == 'Failed') {
        swal({
            title: 'Error',
            text: 'There is an error! Please try again',
            type: 'error'
        });
        setTimeout(function () {
            swal.close();
        },
            5000);
    }


    if (msg == 'PassError') {
        swal({
            title: 'Wrong Credential',
            text: 'Please enter valid credential',
            type: 'error'
        });
        setTimeout(function () {
            swal.close();
        },
            5000);
    }


});