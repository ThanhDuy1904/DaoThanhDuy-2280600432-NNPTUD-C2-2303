let nodemailer = require('nodemailer')
const transporter = nodemailer.createTransport({
    host: process.env.MAILTRAP_HOST || "sandbox.smtp.mailtrap.io",
    port: Number(process.env.MAILTRAP_PORT || 25),
    secure: false, // Use true for port 465, false for port 587
    auth: {
        user: process.env.MAILTRAP_USER || "",
        pass: process.env.MAILTRAP_PASS || "",
    },
});
module.exports = {
    sendMail: async function (to, url) {
        await transporter.sendMail({
            from: '"admin@" <admin@nnptud.com>',
            to: to,
            subject: "mail reset passwrod",
            text: "lick vo day de doi passs", // Plain-text version of the message
            html: "lick vo <a href=" + url + ">day</a> de doi passs", // HTML version of the message
        });
    },
    sendUserPasswordMail: async function (to, username, password) {
        await transporter.sendMail({
            from: '"admin@" <admin@nnptud.com>',
            to: to,
            subject: 'Thong tin tai khoan moi',
            text: 'Xin chao ' + username + ', mat khau tam thoi cua ban la: ' + password,
            html: '<p>Xin chao <b>' + username + '</b>,</p><p>Tai khoan cua ban da duoc tao.</p><p>Mat khau tam thoi: <b>' + password + '</b></p><p>Vui long dang nhap va doi mat khau ngay sau do.</p>'
        });
    }
}