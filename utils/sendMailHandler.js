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
            html: '<div style="max-width:600px;margin:0 auto;font-family:Arial,sans-serif;border:1px solid #e5e7eb;border-radius:10px;overflow:hidden">'
                + '<img src="https://images.unsplash.com/photo-1520607162513-77705c0f0d4a?auto=format&fit=crop&w=1200&q=60" alt="Welcome" style="width:100%;height:180px;object-fit:cover;display:block"/>'
                + '<div style="padding:20px;color:#111827">'
                + '<h2 style="margin:0 0 12px">Chao mung ' + username + '</h2>'
                + '<p style="margin:0 0 12px;line-height:1.5">Tai khoan cua ban da duoc tao thanh cong.</p>'
                + '<p style="margin:0 0 12px;line-height:1.5">Mat khau tam thoi: <b>' + password + '</b></p>'
                + '<p style="margin:0 0 16px;line-height:1.5">Vui long dang nhap va doi mat khau ngay sau do de dam bao an toan.</p>'
                + '<a href="http://localhost:3000" style="display:inline-block;padding:10px 16px;background:#0f766e;color:#ffffff;text-decoration:none;border-radius:6px">Dang nhap ngay</a>'
                + '</div></div>'
        });
    }
}