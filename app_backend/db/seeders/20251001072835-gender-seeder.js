'use strict';

/** @type {import('sequelize-cli').Migration} */
module.exports = {
  async up (queryInterface, Sequelize) {
     await queryInterface.bulkInsert('genders', [
      {
        name: 'Man',
        gender_code:'M',
        created_at: new Date(),
        updated_at: new Date()
      },
      {
        name: 'Woman',
        gender_code:'W',
        created_at: new Date(),
        updated_at: new Date()
      },
      {
        name: 'Kids',
        gender_code:'K',
        created_at: new Date(),
        updated_at: new Date()
      }
     ], {});
  },

  async down (queryInterface, Sequelize) {
    /**
     * Add commands to revert seed here.
     *
     * Example:
     * await queryInterface.bulkDelete('People', null, {});
     */
  }
};
