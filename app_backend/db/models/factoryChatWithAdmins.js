const { types } = require("pg");
module.exports = (sequelize, DataTypes) => {
  const factoryChatWithAdmins = sequelize.define(
    "factory_chat_with_admins",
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
      type: {
        type: DataTypes.ENUM("manufacturer", "service_provider"),
        allowNull: true,
      },
      assigned_user: {
        type: DataTypes.INTEGER,
        allowNull: true,
        references: {
          model: "users",
          key: "id",
        },
        onDelete: "SET NULL",
      },
    },
    {
      underscored: true,
      timestamps: true,
      indexes: [{ fields: ["to"] }, { fields: ["from"] }],
    }
  );
  //Association
  factoryChatWithAdmins.associate = (models) => {
    factoryChatWithAdmins.belongsTo(models.users, { foreignKey: "to", as: "ToUser" });
    factoryChatWithAdmins.belongsTo(models.users, {foreignKey: "from",as: "FromUser",});
    factoryChatWithAdmins.hasMany(models.factoryMessageWithAdmins, {foreignKey: "chat_id"});
     factoryChatWithAdmins.belongsTo(models.users, {foreignKey: "assigned_user",as: "AssignedUser"});
  };
  return factoryChatWithAdmins;
};