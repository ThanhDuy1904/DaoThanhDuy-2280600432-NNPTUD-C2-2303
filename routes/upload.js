var express = require("express");
var router = express.Router();
let { uploadImage, uploadExcel } = require('../utils/uploadHandler')
let path = require('path')
let excelJS = require('exceljs')
let fs = require('fs');
let crypto = require('crypto')
let productModel = require('../schemas/products')
let InventoryModel = require('../schemas/inventories')
let userModel = require('../schemas/users')
let roleModel = require('../schemas/roles')
let cartModel = require('../schemas/cart')
let mongoose = require('mongoose')
let slugify = require('slugify')
let mailHandler = require('../utils/sendMailHandler')
let { checkLogin, checkRole } = require('../utils/authHandler')

function generateRandomPassword(length = 16) {
    const chars = 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789!@#$%^&*';
    let result = '';
    for (let i = 0; i < length; i++) {
        result += chars[crypto.randomInt(0, chars.length)];
    }
    return result;
}

router.post('/single', uploadImage.single('file'), function (req, res, next) {
    if (!req.file) {
        res.status(404).send({
            message: "file upload rong"
        })
    } else {
        res.send(req.file.path)
    }
})
router.post('/multiple', uploadImage.array('files'), function (req, res, next) {
    if (!req.files) {
        res.status(404).send({
            message: "file upload rong"
        })
    } else {
        let data = req.body;
        console.log(data);
        let result = req.files.map(f => {
            return {
                filename: f.filename,
                path: f.path,
                size: f.size
            }
        })
        res.send(result)
    }
})
router.get('/:filename', function (req, res, next) {
    let fileName = req.params.filename;
    let pathFile = path.join(__dirname, '../uploads', fileName)
    res.sendFile(pathFile)

})

router.post('/excel', uploadExcel.single('file'), async function (req, res, next) {
    if (!req.file) {
        res.status(404).send({
            message: "file upload rong"
        })
    } else {
        //workbook->worksheet-row/column->cell
        let pathFile = path.join(__dirname, '../uploads', req.file.filename)
        let workbook = new excelJS.Workbook();
        await workbook.xlsx.readFile(pathFile);
        let worksheet = workbook.worksheets[0];
        let products = await productModel.find({});
        let getTitle = products.map(p => p.title)
        let getSku = products.map(p => p.sku)
        let result = [];
        let errors = [];
        for (let index = 2; index <= worksheet.rowCount; index++) {
            let errorRow = [];
            const row = worksheet.getRow(index)
            let sku = row.getCell(1).value;//unique
            let title = row.getCell(2).value;
            let category = row.getCell(3).value;
            let price = Number.parseInt(row.getCell(4).value);
            let stock = Number.parseInt(row.getCell(5).value);
            //validate
            if (price < 0 || isNaN(price)) {
                errorRow.push("dinh dang price chua dung " + price)
            }
            if (stock < 0 || isNaN(stock)) {
                errorRow.push("dinh dang stock chua dung " + stock)
            }
            if (getTitle.includes(title)) {
                errorRow.push("title da ton tai")
            }
            if (getSku.includes(sku)) {
                errorRow.push("sku da ton tai")
            }
            if (errorRow.length > 0) {
                result.push({ success: false, data: errorRow })
                continue;
            } else {
                let session = await mongoose.startSession()
                session.startTransaction()
                try {
                    let newObj = new productModel({
                        sku: sku,
                        title: title,
                        slug: slugify(title, {
                            replacement: '-', remove: undefined,
                            locale: 'vi',
                            trim: true
                        }), price: price,
                        description: title,
                        category: category
                    })
                    let newProduct = await newObj.save({ session });
                    let newInv = new InventoryModel({
                        product: newProduct._id,
                        stock: stock
                    })
                    newInv = await newInv.save({ session })
                    await newInv.populate('product')
                    await session.commitTransaction();
                    await session.endSession()
                    getSku.push(sku);
                    getTitle.push(title)
                    result.push({ success: true, data: newInv });
                } catch (error) {
                    await session.abortTransaction();
                    await session.endSession()
                    errorRow.push(error.message)
                    result.push({ success: false, data: errorRow })
                }
            }
        }
        result = result.map(function (e, index) {
            if (e.success) {
                return (index + 1) + ": " + e.data.product.title
            } else {
                return (index + 1) + ": " + e.data
            }
        })
        res.send(result)
        fs.unlinkSync(pathFile);

    }
})

router.post('/users', checkLogin, checkRole('ADMIN', 'MODERATOR'), uploadExcel.single('file'), async function (req, res, next) {
    if (!req.file) {
        return res.status(404).send({
            message: 'file upload rong'
        });
    }

    const pathFile = path.join(__dirname, '../uploads', req.file.filename);
    const workbook = new excelJS.Workbook();
    const result = [];

    try {
        await workbook.xlsx.readFile(pathFile);
        const worksheet = workbook.worksheets[0];
        const userRole = await roleModel.findOne({
            name: /^user$/i,
            isDeleted: false
        });

        if (!userRole) {
            return res.status(400).send({
                message: 'Khong tim thay role user. Vui long tao role USER truoc khi import.'
            });
        }

        const existingUsers = await userModel.find({ isDeleted: false }).select('username email');
        const usernameSet = new Set(existingUsers.map(u => String(u.username).toLowerCase()));
        const emailSet = new Set(existingUsers.map(u => String(u.email).toLowerCase()));

        for (let index = 2; index <= worksheet.rowCount; index++) {
            const row = worksheet.getRow(index);
            const username = String(row.getCell(1).value || '').trim();
            const email = String(row.getCell(2).value || '').trim().toLowerCase();
            const rowErrors = [];

            if (!username) {
                rowErrors.push('username khong duoc rong');
            }

            const emailRegex = /^\S+@\S+\.\S+$/;
            if (!email || !emailRegex.test(email)) {
                rowErrors.push('email khong dung dinh dang');
            }

            if (usernameSet.has(username.toLowerCase())) {
                rowErrors.push('username da ton tai');
            }

            if (emailSet.has(email)) {
                rowErrors.push('email da ton tai');
            }

            if (rowErrors.length > 0) {
                result.push({
                    row: index,
                    success: false,
                    data: rowErrors
                });
                continue;
            }

            const plainPassword = generateRandomPassword(16);
            const session = await mongoose.startSession();
            session.startTransaction();

            try {
                const newUser = new userModel({
                    username,
                    email,
                    password: plainPassword,
                    role: userRole._id
                });

                const savedUser = await newUser.save({ session });
                await new cartModel({ user: savedUser._id }).save({ session });
                await session.commitTransaction();
                await session.endSession();

                usernameSet.add(username.toLowerCase());
                emailSet.add(email);

                await mailHandler.sendUserPasswordMail(email, username, plainPassword);
                result.push({
                    row: index,
                    success: true,
                    data: {
                        username,
                        email,
                        passwordSent: true
                    }
                });
            } catch (error) {
                await session.abortTransaction();
                await session.endSession();

                result.push({
                    row: index,
                    success: false,
                    data: [error.message]
                });
            }
        }

        return res.send(result);
    } catch (error) {
        return res.status(400).send({ message: error.message });
    } finally {
        if (fs.existsSync(pathFile)) {
            fs.unlinkSync(pathFile);
        }
    }
})


module.exports = router;