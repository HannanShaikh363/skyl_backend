'use strict';
const bcrypt = require("bcryptjs");

/** @type {import('sequelize-cli').Migration} */
module.exports = {
  async up (queryInterface, Sequelize) {
    const passwordHash = await bcrypt.hash("admin123",10);

    await queryInterface.bulkInsert('users',[{
      name: "Admin",
      phone:12345678,
      email: "admin@skyl.com",
      password :passwordHash,
      role_id: 1,
      is_active :true,
      is_guest:false,
      created_at : new Date(),
      updated_at : new Date()
  }],{});
  },

  async down (queryInterface, Sequelize) {
   await queryInterface.bulkDelete("users",{email:"admin@skyl.com"});
  }
};
