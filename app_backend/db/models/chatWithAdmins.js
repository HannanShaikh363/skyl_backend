const { types } = require("pg");
module.exports = (sequelize, DataTypes) => {
  const chatWithAdmins = sequelize.define(
    "chat_with_admins",
    {
      to: {
        type: DataTypes.INTEGER,
        allowNull: false,
        references: {
          model: "users",
          key: "id",
        },
      },
      from: {
        type: DataTypes.INTEGER,
        allowNull: false,
        references: {
          model: "users",
          key: "id",
        },
      },
    },
    {
      underscored: true,
      timestamps: true,
      indexes: [{ fields: ["to"] }, { fields: ["from"] }],
    }
  );
  //Association
  chatWithAdmins.associate = (models) => {
    chatWithAdmins.belongsTo(models.users, { foreignKey: "to", as: "ToUser" });
    chatWithAdmins.belongsTo(models.users, {foreignKey: "from",as: "FromUser",});
    chatWithAdmins.hasMany(models.messageWithAdmins, {foreignKey: "chat_id"});
  };
  return chatWithAdmins;
};